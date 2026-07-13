import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SupabaseCartRepository } from "@/infrastructure/cart/supabase-cart-repository";
import { SupabaseProductRepository } from "@/infrastructure/products/supabase-product-repository";
import { SupabaseAddressRepository } from "@/infrastructure/cart/supabase-address-repository";
import { GetCart } from "@/application/cart/use-cases/GetCart";
import { ManageAddresses } from "@/application/cart/use-cases/ManageAddresses";
import CheckoutClientPage from "./CheckoutClientPage";

export const metadata = {
  title: "Checkout — Tinted",
  description: "Complete your order details and shipping details.",
};

export default async function CheckoutPage() {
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
    redirect("/login?redirect=/checkout");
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

  const cartRepository = new SupabaseCartRepository(supabase);
  const productRepository = new SupabaseProductRepository(supabase);
  const addressRepository = new SupabaseAddressRepository(supabase);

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

  const manageAddressesUseCase = new ManageAddresses(addressRepository);
  const addresses = await manageAddressesUseCase.list(user.id);

  return <CheckoutClientPage initialCart={cartSummary} initialAddresses={addresses} />;
}
