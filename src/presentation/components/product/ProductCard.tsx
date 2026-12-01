"use client";

import Link from "next/link";
import { Star, ShoppingBag, Package } from "lucide-react";
import { Product } from "@/domain/products/entities/product";
import { WishlistHeart } from "@/presentation/components/product/WishlistHeart";

export type ProductCardItem = Pick<Product, "id" | "title" | "price"> & Partial<Product>;

interface ProductCardProps {
  product: ProductCardItem;
  badgeText?: string;
  rating?: number;
}

export function ProductCard({ product, badgeText, rating }: ProductCardProps) {
  const hasDiscount = product.discounted_price != null && product.discounted_price < product.price;
  const discountPct = hasDiscount
    ? Math.round(((product.price - (product.discounted_price as number)) / product.price) * 100)
    : 0;

  // Check for real rating & review count
  const rawRating = product.avg_rating ?? product.rating ?? rating;
  const reviewCount = product.review_count ?? product.total_reviews;
  const hasRealRating = rawRating != null && Number(rawRating) > 0;

  // Derive thumbnail image url
  const imageUrl = product.thumbnail_url || product.product_images?.[0]?.image_url;

  // Determine badge text (e.g., "50% off", "SALE", "NEW")
  const computedBadge = badgeText || (hasDiscount ? `${discountPct}% off` : undefined);

  return (
    <div className="group flex flex-col transition-all duration-300">
      {/* Image Container with smooth rounded corners matching reference design */}
      <div className="relative aspect-[4/5] sm:aspect-square w-full rounded-[22px] sm:rounded-[24px] overflow-hidden bg-[#F7F2EC] shadow-2xs group-hover:shadow-md transition-shadow duration-300">
        <Link href={`/products/${product.id}`} className="block w-full h-full">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={product.title}
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-stone-300">
              <Package className="w-12 h-12" />
            </div>
          )}
        </Link>

        {/* Top Left Badge (Dark forest green / warm pill style) */}
        {computedBadge && (
          <div className="absolute top-3.5 left-3.5 z-10 bg-[#1C3A27] text-white text-[11px] font-bold px-3 py-1 rounded-full shadow-sm tracking-wide">
            {computedBadge}
          </div>
        )}

        {/* Top Right Floating Action Buttons Stack */}
        <div className="absolute top-3.5 right-3.5 z-10 flex flex-col gap-2">
          {/* Wishlist Heart Icon Circle */}
          <WishlistHeart
            productId={product.id}
            className="shadow-sm border-0 bg-white/95 text-stone-700 hover:text-[#C04A28] hover:scale-110 active:scale-95 transition-transform"
          />

          {/* Quick View / Add to Cart Circle */}
          <Link
            href={`/products/${product.id}`}
            className="p-2 rounded-full bg-white/95 backdrop-blur-sm shadow-sm text-stone-700 hover:text-[#C04A28] hover:scale-110 active:scale-95 transition-all duration-200 flex items-center justify-center"
            title="View details"
          >
            <ShoppingBag className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Metadata Info below Image */}
      <div className="pt-3 px-1 flex flex-col flex-grow">
        {/* Category & Rating Row */}
        <div className="flex items-center justify-between text-xs gap-2">
          <span className="text-stone-400 font-medium tracking-wide truncate max-w-[70%]">
            {product.category || "Handmade"}
          </span>
          
          {/* Real Rating or Placeholder */}
          {hasRealRating ? (
            <div className="flex items-center gap-1 text-amber-500 font-bold shrink-0">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span className="text-[12px] text-stone-800 font-extrabold">
                {Number(rawRating).toFixed(1)}
                {reviewCount ? ` (${reviewCount})` : ""}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1 text-stone-400 font-medium shrink-0">
              <Star className="w-3 h-3 text-stone-300 fill-stone-100" />
              <span className="text-[11px]">New</span>
            </div>
          )}
        </div>

        {/* Product Title */}
        <Link
          href={`/products/${product.id}`}
          className="font-bold text-[#332A24] group-hover:text-[#C04A28] transition-colors text-sm sm:text-base mt-1 line-clamp-1 block leading-snug"
        >
          {product.title}
        </Link>

        {/* Price Row (Not bold, terracotta color as before) */}
        <div className="flex items-baseline gap-1.5 mt-1">
          <span className="font-normal text-sm sm:text-base text-[#C04A28]">
            ₹{hasDiscount ? product.discounted_price : product.price}
          </span>
          {hasDiscount && (
            <span className="text-xs text-stone-400 line-through font-normal">
              ₹{product.price}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
