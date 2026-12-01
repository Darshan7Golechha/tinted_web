import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  MapPin, BadgeCheck, Package2, Truck,
  Star,
} from "lucide-react";
import ProductGallery from "./ProductGallery";
import AddToCartSection from "./AddToCartSection";
import ProductReviewsSection from "./ProductReviewsSection";
import MessageArtisanButton from "@/presentation/components/chat/MessageArtisanButton";
import { ProductCard } from "@/presentation/components/product/ProductCard";

interface Props {
  params: Promise<{ id: string }>;
}

async function getProductData(id: string) {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll(); },
        setAll(list: any) {
          try { list.forEach(({ name, value, options }: any) => cookieStore.set(name, value, options)); }
          catch {}
        },
      },
    }
  );

  const { data: product, error } = await supabase
    .from("products")
    .select(`
      *,
      product_images ( image_url, sort_order ),
      product_variants ( id, variant_type, variant_name, price_modifier, stock_status, sort_order )
    `)
    .eq("id", id)
    .eq("is_published", true)
    .eq("is_archived", false)
    .single();

  if (error || !product) return null;

  // Sort
  product.product_images?.sort((a: any, b: any) => a.sort_order - b.sort_order);
  product.product_variants?.sort((a: any, b: any) => a.sort_order - b.sort_order);

  // Seller info
  const { data: sellerProfile } = await supabase
    .from("seller_profiles")
    .select("store_name, store_slug, city, state, is_verified, verification_expires_at, total_sales")
    .eq("id", product.seller_id)
    .single();

  const { data: baseProfile } = await supabase
    .from("profiles")
    .select("avatar_url")
    .eq("id", product.seller_id)
    .single();

  const { data: { user } } = await supabase.auth.getUser();

  const isVerifiedActive =
    sellerProfile?.is_verified &&
    (!sellerProfile.verification_expires_at ||
      new Date(sellerProfile.verification_expires_at) > new Date());

  // Fetch up to 12 published products from this seller (excluding current product) to select 4 randomly
  let sellerRelatedProducts: any[] = [];
  const { data: sellerProducts } = await supabase
    .from("products")
    .select(`
      *,
      product_images ( image_url, sort_order )
    `)
    .eq("seller_id", product.seller_id)
    .neq("id", id)
    .eq("is_published", true)
    .eq("is_archived", false)
    .limit(12);

  if (sellerProducts && sellerProducts.length > 0) {
    const shuffled = [...sellerProducts].sort(() => 0.5 - Math.random());
    sellerRelatedProducts = shuffled.slice(0, 4).map((p: any) => ({
      ...p,
      thumbnail_url: p.thumbnail_url || p.product_images?.[0]?.image_url || null,
    }));
  }

  // Check if authenticated user has a delivered/completed order for this product within 60 days
  let eligibleOrderId: string | null = null;
  if (user) {
    const cutoff = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString();
    const { data: orderItem } = await supabase
      .from("order_items")
      .select("order_id, orders!inner(status, buyer_id, updated_at)")
      .eq("product_id", id)
      .eq("orders.buyer_id", user.id)
      .in("orders.status", ["delivered", "completed"])
      .gte("orders.updated_at", cutoff)
      .limit(1)
      .maybeSingle();

    if (orderItem) {
      // Check if buyer already reviewed this product for this order
      const { data: existingReview } = await supabase
        .from("product_reviews")
        .select("id")
        .eq("product_id", id)
        .eq("buyer_id", user.id)
        .eq("order_id", orderItem.order_id)
        .maybeSingle();

      if (!existingReview) {
        eligibleOrderId = orderItem.order_id;
      }
    }
  }

  return { product, sellerProfile, baseProfile, user, isVerifiedActive, eligibleOrderId, sellerRelatedProducts };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const data = await getProductData(id);
  if (!data) return { title: "Product not found — Tinted" };
  const { product } = data;
  return {
    title: `${product.title} — Tinted`,
    description: product.description?.slice(0, 160) ?? undefined,
    openGraph: {
      title: product.title,
      images: product.product_images?.[0]
        ? [{ url: product.product_images[0].image_url }]
        : [],
    },
  };
}

export default async function ProductDetailPage({ params }: Props) {
  const { id } = await params;
  const data = await getProductData(id);
  if (!data) notFound();

  const { product, sellerProfile, baseProfile, user, isVerifiedActive, eligibleOrderId, sellerRelatedProducts } = data;

  const images: string[] = (product.product_images ?? []).map((i: any) => i.image_url);
  const variants          = product.product_variants ?? [];
  const hasDiscount       = product.discounted_price != null && product.discounted_price < product.price;
  const discountPct       = hasDiscount
    ? Math.round(((product.price - product.discounted_price) / product.price) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-4 py-8 pb-24 lg:pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">

          {/* ── Left: Gallery ─────────────────────────────────────────────── */}
          <ProductGallery images={images} title={product.title} />

          {/* ── Right: Details ────────────────────────────────────────────── */}
          <div className="space-y-6">

            {/* Category + title */}
            <div>
              <p className="text-xs text-indigo-600 font-semibold uppercase tracking-wider mb-1">
                {product.category}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold font-display text-gray-900 leading-snug">
                {product.title}
              </h1>
            </div>

            {/* Price */}
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-gray-900">
                ₹{hasDiscount ? product.discounted_price : product.price}
              </span>
              {hasDiscount && (
                <>
                  <span className="text-lg text-gray-400 line-through">₹{product.price}</span>
                  <span className="bg-red-100 text-red-700 text-xs font-bold px-2.5 py-0.5 rounded-full">
                    -{discountPct}% OFF
                  </span>
                </>
              )}
            </div>

            {/* MOQ notice */}
            {product.moq > 1 && (
              <div className="bg-amber-50/80 border border-amber-200/80 rounded-2xl px-4 py-2.5 text-xs font-semibold text-amber-900 flex items-center gap-2">
                <Package2 className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Minimum Order Quantity: {product.moq} units</span>
              </div>
            )}

            {/* Ratings & Description */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-gray-900 tracking-wide uppercase">About this product</h3>
                {product.avg_rating != null && product.review_count > 0 ? (
                  <div className="flex items-center gap-1.5 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200/60 text-xs text-amber-900 font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{product.avg_rating.toFixed(1)}</span>
                    <span className="text-amber-700/70 font-normal">({product.review_count})</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-xs text-gray-400 font-medium">
                    <Star className="w-3.5 h-3.5 text-gray-300" />
                    <span>No reviews yet</span>
                  </div>
                )}
              </div>

              {product.description && (
                <p className="text-sm text-gray-600 whitespace-pre-wrap leading-relaxed">
                  {product.description}
                </p>
              )}
            </div>

            {/* Add to cart / MTO / Notify Me */}
            <AddToCartSection
              productId={product.id}
              productTitle={product.title}
              productType={product.product_type}
              stockStatus={variants?.[0]?.stock_status ?? "in_stock"}
              basePrice={product.price}
              discountedPrice={product.discounted_price}
              moq={product.moq}
              variants={variants}
              giftWrapAvailable={product.gift_wrap_available}
              giftWrapPrice={product.gift_wrap_price}
              personalisationInstructions={product.personalisation_instructions}
              isAuthenticated={!!user}
              userEmail={user?.email ?? ""}
              acceptsBulkOrders={product.accepts_bulk_orders}
              minBulkQuantity={product.min_bulk_quantity}
            />

            {/* Divider */}
            <hr className="border-gray-100" />

            {/* Premium Aesthetic Seller Info Card */}
            {sellerProfile && (
              <div className="bg-gradient-to-br from-slate-50 via-white to-indigo-50/40 rounded-3xl p-5 border border-indigo-100/80 shadow-xs hover:shadow-sm transition-all space-y-4">
                <div className="flex items-center gap-4">
                  <div className="relative w-14 h-14 rounded-2xl overflow-hidden bg-gradient-to-tr from-indigo-500 to-purple-500 shrink-0 border-2 border-white shadow-md">
                    {baseProfile?.avatar_url ? (
                      <Image
                        src={baseProfile.avatar_url}
                        alt={sellerProfile.store_name}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white font-bold text-xl">
                        {sellerProfile.store_name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        href={`/shop/${sellerProfile.store_slug}`}
                        className="text-base font-bold text-gray-900 hover:text-indigo-600 transition-colors truncate"
                      >
                        {sellerProfile.store_name}
                      </Link>
                      {isVerifiedActive && (
                        <span className="inline-flex items-center gap-1 bg-indigo-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-2xs">
                          <BadgeCheck className="w-3 h-3" />
                          Verified
                        </span>
                      )}
                    </div>
                    
                    {(sellerProfile.city || sellerProfile.state) && (
                      <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                        {[sellerProfile.city, sellerProfile.state].filter(Boolean).join(", ")}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-gray-100">
                  <Link
                    href={`/shop/${sellerProfile.store_slug}`}
                    className="text-xs text-indigo-600 hover:text-indigo-800 font-bold hover:underline transition-colors flex items-center gap-1"
                  >
                    View Storefront &rarr;
                  </Link>
                  <MessageArtisanButton
                    sellerId={product.seller_id}
                    storeName={sellerProfile.store_name}
                    isAuthenticated={!!user}
                    currentUserId={user?.id || null}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Related Products from Seller ───────────────────────────── */}
        {sellerRelatedProducts && sellerRelatedProducts.length > 0 && (
          <section className="mt-16 pt-10 border-t border-stone-200/80 space-y-6">
            <div className="flex items-end justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold font-display text-[#332A24]">
                  Check out more from {sellerProfile?.store_name || "this seller"}
                </h2>
                <p className="text-xs sm:text-sm text-stone-500 mt-1">
                  Handcrafted creations from the same seller
                </p>
              </div>
              {sellerProfile?.store_slug && (
                <Link
                  href={`/shop/${sellerProfile.store_slug}`}
                  className="text-xs sm:text-sm font-bold text-[#C04A28] hover:underline"
                >
                  View full store &rarr;
                </Link>
              )}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
              {sellerRelatedProducts.map((relProd: any) => (
                <ProductCard key={relProd.id} product={relProd} />
              ))}
            </div>
          </section>
        )}

        {/* ── Reviews Section ──────────────────────────────────────── */}
        <ProductReviewsSection
          productId={product.id}
          isAuthenticated={!!user}
          isSeller={user?.id === product.seller_id}
          eligibleOrderId={eligibleOrderId}
          productTitle={product.title}
          storeName={sellerProfile?.store_name}
        />
      </div>
    </div>
  );
}
