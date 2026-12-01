import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SupabaseCartRepository } from "@/infrastructure/cart/supabase-cart-repository";
import { SupabaseProductRepository } from "@/infrastructure/products/supabase-product-repository";
import { SupabaseAddressRepository } from "@/infrastructure/cart/supabase-address-repository";
import { GetCart } from "@/application/cart/use-cases/GetCart";
import { ManageAddresses } from "@/application/cart/use-cases/ManageAddresses";
import { CartSummary } from "@/domain/cart/entities/cart-item";
import CheckoutClientPage from "./CheckoutClientPage";

export const metadata = {
  title: "Checkout — Tinted",
  description: "Complete your order details and shipping details.",
};

interface CheckoutPageProps {
  searchParams: Promise<{
    bulkQuoteId?: string;
  }>;
}

export default async function CheckoutPage({ searchParams }: CheckoutPageProps) {
  const { bulkQuoteId } = await searchParams;
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: any[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {}
        },
      },
    }
  );

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    redirect(`/login?redirect=/checkout${bulkQuoteId ? `?bulkQuoteId=${bulkQuoteId}` : ""}`);
  }

  // Check if profile is active
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_active")
    .eq("id", user.id)
    .single();

  if (!profile || !profile.is_active) {
    redirect("/suspended");
  }

  const addressRepository = new SupabaseAddressRepository(supabase);
  const manageAddressesUseCase = new ManageAddresses(addressRepository);
  const addresses = await manageAddressesUseCase.list(user.id);

  // ── Handle Bulk Quote Checkout ───────────────────────────────────────────────
  if (bulkQuoteId) {
    const { data: quote, error: quoteErr } = await supabase
      .from("bulk_quotes")
      .select("*")
      .eq("id", bulkQuoteId)
      .maybeSingle();

    if (quoteErr || !quote) {
      console.error("[CheckoutPage] Bulk quote query error:", quoteErr?.message);
      redirect("/chats");
    }

    const { data: bulkReq } = await supabase
      .from("bulk_requests")
      .select("*")
      .eq("id", quote.bulk_request_id)
      .maybeSingle();

    if (!bulkReq) {
      console.error("[CheckoutPage] Bulk request not found for quote:", quote.id);
      redirect("/chats");
    }

    const { data: product } = await supabase
      .from("products")
      .select("id, title, price, thumbnail_url, gift_wrap_available, gift_wrap_price")
      .eq("id", bulkReq.product_id)
      .maybeSingle();

    const { data: sellerProf } = await supabase
      .from("seller_profiles")
      .select("store_name")
      .eq("id", bulkReq.seller_id)
      .maybeSingle();

    const storeName = sellerProf?.store_name || "Artisan Shop";
    const prodTitle = product?.title || "Bulk Product";
    const prodThumb = product?.thumbnail_url || null;

    const bulkCartItem = {
      id: `bulk-${quote.id}`,
      buyerId: user.id,
      productId: bulkReq.product_id,
      variantId: null,
      quantity: quote.quantity,
      createdAt: new Date(),
      updatedAt: new Date(),
      isAvailable: true,
      product: {
        id: bulkReq.product_id,
        title: prodTitle,
        price: Number(quote.unit_price),
        discounted_price: null,
        thumbnail_url: prodThumb,
      },
    };

    const bulkCartSummary: CartSummary = {
      items: [bulkCartItem],
      sellerGroups: [
        {
          sellerId: bulkReq.seller_id,
          storeName,
          storeSlug: "",
          items: [bulkCartItem],
          subtotal: Number(quote.subtotal),
          shippingCost: Number(quote.shipping_cost),
          giftWrapCost: 0,
          total: Number(quote.total_price),
          giftWrapAvailable: false,
        },
      ],
      totalItems: quote.quantity,
      totalAmount: Number(quote.total_price),
    };

    return (
      <CheckoutClientPage
        initialCart={bulkCartSummary}
        initialAddresses={addresses}
        bulkQuoteId={bulkQuoteId}
      />
    );
  }

  // ── Handle Standard Cart Checkout ───────────────────────────────────────────
  const cartRepository = new SupabaseCartRepository(supabase);
  const productRepository = new SupabaseProductRepository(supabase);
  const getCartUseCase = new GetCart(cartRepository, productRepository, supabase);
  const cartSummary = await getCartUseCase.execute(user.id);

  if (cartSummary.items.length === 0) {
    redirect("/cart");
  }

  // Ensure no stale items are checked out
  const hasStaleItems = cartSummary.items.some((i) => !i.isAvailable);
  if (hasStaleItems) {
    redirect("/cart");
  }

  return <CheckoutClientPage initialCart={cartSummary} initialAddresses={addresses} />;
}
