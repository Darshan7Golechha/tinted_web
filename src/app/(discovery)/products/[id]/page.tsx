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

  return { product, sellerProfile, baseProfile, user, isVerifiedActive, eligibleOrderId };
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

  const { product, sellerProfile, baseProfile, user, isVerifiedActive, eligibleOrderId } = data;

  const images: string[] = (product.product_images ?? []).map((i: any) => i.image_url);
  const variants          = product.product_variants ?? [];
  const hasDiscount       = product.discounted_price != null && product.discounted_price < product.price;
  const discountPct       = hasDiscount
    ? Math.round(((product.price - product.discounted_price) / product.price) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">

          {/* ── Left: Gallery ─────────────────────────────────────────────── */}
          <ProductGallery images={images} title={product.title} />

          {/* ── Right: Details ────────────────────────────────────────────── */}
          <div className="space-y-6">

            {/* Category + title */}
            <div>
              <p className="text-xs text-indigo-600 font-semibold uppercase tracking-wide mb-1">
                {product.category}
              </p>
              <h1 className="text-2xl font-bold text-gray-900 leading-snug">
                {product.title}
              </h1>
            </div>

            {/* Ratings placeholder */}
            {product.avg_rating != null && product.review_count > 0 && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span className="font-semibold">{product.avg_rating.toFixed(1)}</span>
                <span className="text-gray-400">({product.review_count} reviews)</span>
              </div>
            )}

            {/* Price */}
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-gray-900">
                ₹{hasDiscount ? product.discounted_price : product.price}
              </span>
              {hasDiscount && (
                <>
                  <span className="text-lg text-gray-400 line-through">₹{product.price}</span>
                  <span className="bg-red-100 text-red-700 text-sm font-bold px-2 py-0.5 rounded-full">
                    -{discountPct}%
                  </span>
                </>
              )}
            </div>

            {/* Shipping */}
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Truck className="w-4 h-4 text-gray-400" />
              {product.shipping_cost === 0 ? (
                <span className="text-green-700 font-medium">Free shipping</span>
              ) : (
                <span>Shipping: ₹{product.shipping_cost}</span>
              )}
              {product.delivery_estimate && (
                <span className="text-gray-400">· {product.delivery_estimate}</span>
              )}
            </div>

            {/* MOQ notice */}
            {product.moq > 1 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 text-sm text-amber-800">
                Minimum order: {product.moq} units
              </div>
            )}

            {/* Description */}
            {product.description && (
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">About this product</h3>
                <p className="text-sm text-gray-600 whitespace-pre-wrap leading-relaxed">
                  {product.description}
                </p>
              </div>
            )}

            {/* Add to cart / MTO / Notify Me */}
            <AddToCartSection
              productId={product.id}
              productType={product.product_type}
              stockStatus={(product as any).stock_status ?? "in_stock"}
              basePrice={product.price}
              discountedPrice={product.discounted_price}
              moq={product.moq}
              variants={variants}
              giftWrapAvailable={product.gift_wrap_available}
              giftWrapPrice={product.gift_wrap_price}
              personalisationInstructions={product.personalisation_instructions}
              isAuthenticated={!!user}
              userEmail={user?.email ?? ""}
            />

            {/* Divider */}
            <hr className="border-gray-100" />

            {/* Seller info card */}
            {sellerProfile && (
              <div className="flex items-start gap-4 bg-gray-50 rounded-xl p-4">
                <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-indigo-100 shrink-0">
                  {baseProfile?.avatar_url ? (
                    <Image
                      src={baseProfile.avatar_url}
                      alt={sellerProfile.store_name}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <span className="text-lg font-bold text-indigo-400">
                        {sellerProfile.store_name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link
                      href={`/shop/${sellerProfile.store_slug}`}
                      className="text-sm font-semibold text-gray-900 hover:text-indigo-600 transition-colors"
                    >
                      {sellerProfile.store_name}
                    </Link>
                    {isVerifiedActive && (
                      <span className="inline-flex items-center gap-1 bg-indigo-100 text-indigo-700
                                       text-[10px] font-semibold px-2 py-0.5 rounded-full">
                        <BadgeCheck className="w-3 h-3" />
                        Verified
                      </span>
                    )}
                  </div>
                  {(sellerProfile.city || sellerProfile.state) && (
                    <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {[sellerProfile.city, sellerProfile.state].filter(Boolean).join(", ")}
                    </p>
                  )}
                  <div className="flex items-center justify-between gap-3 mt-3 pt-3 border-t border-gray-200/50">
                    <Link
                      href={`/shop/${sellerProfile.store_slug}`}
                      className="text-xs text-indigo-600 hover:underline font-semibold"
                    >
                      View all products →
                    </Link>
                    <MessageArtisanButton
                      sellerId={product.seller_id}
                      storeName={sellerProfile.store_name}
                      isAuthenticated={!!user}
                      currentUserId={user?.id || null}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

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
