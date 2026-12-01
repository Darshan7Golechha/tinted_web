"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart,
  ShoppingCart,
  Trash2,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Package,
  Share2,
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";

interface Props {
  initialWishlist: { id: string; name: string; share_token: string } | null;
  initialItems: Array<{
    id: string;
    product: {
      id: string;
      title: string;
      price: number;
      discounted_price?: number | null;
      thumbnail_url?: string | null;
      category: string;
      is_published: boolean;
      is_archived: boolean;
    } | null;
  }>;
}

export default function WishlistClientPage({ initialWishlist, initialItems }: Props) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [loadingItemId, setLoadingItemId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleRemoveItem = async (itemId: string, productId: string) => {
    if (!initialWishlist) return;
    setLoadingItemId(itemId);
    try {
      const res = await fetch(`/api/wishlists/${initialWishlist.id}/items?productId=${productId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setItems((prev) => prev.filter((i) => i.id !== itemId));
      }
    } catch (err) {
      console.error("Failed to remove item", err);
    } finally {
      setLoadingItemId(null);
    }
  };

  const handleAddToCart = async (itemId: string, productId: string, productTitle: string) => {
    setLoadingItemId(itemId);
    try {
      // 1. Add item to cart
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: productId, quantity: 1 }),
      });

      if (res.ok) {
        // 2. Remove item from wishlist database if wishlist exists
        if (initialWishlist?.id) {
          await fetch(`/api/wishlists/${initialWishlist.id}/items?productId=${productId}`, {
            method: "DELETE",
          });
        }

        // 3. Remove item from local wishlist state
        setItems((prev) => prev.filter((i) => i.id !== itemId));

        // 4. Update cart badges & show custom toast notification
        window.dispatchEvent(new CustomEvent("tinted:badge-update", { detail: { type: "cart" } }));
        window.dispatchEvent(
          new CustomEvent("tinted:toast", {
            detail: {
              type: "success",
              title: "Moved to Cart",
              message: `${productTitle} has been moved to your cart.`,
              actionUrl: "/cart",
              actionText: "View Cart",
            },
          })
        );
      } else {
        const json = await res.json();
        window.dispatchEvent(
          new CustomEvent("tinted:toast", {
            detail: {
              type: "error",
              title: "Could Not Move Item",
              message: json.error?.message || "Failed to add item to cart.",
            },
          })
        );
      }
    } catch (err) {
      console.error("Error moving item to cart:", err);
    } finally {
      setLoadingItemId(null);
    }
  };

  const handleShare = () => {
    if (!initialWishlist?.share_token) return;
    const shareUrl = `${window.location.origin}/giftlist/${initialWishlist.share_token}`;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="space-y-8">
      {/* Header with Back button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-6">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={() => router.back()}
            className="rounded-xl border-gray-200 text-gray-600 hover:text-gray-900 shrink-0"
            title="Go back"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold font-display text-gray-900 tracking-tight flex items-center gap-2">
              <Heart className="w-7 h-7 text-red-500 fill-red-500" />
              My Wishlist
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Saved handcrafted gifts you love.
            </p>
          </div>
        </div>

        {initialWishlist?.share_token && (
          <Button
            variant="outline"
            onClick={handleShare}
            className="rounded-xl flex items-center gap-2 text-xs font-bold border-gray-200"
          >
            <Share2 className="w-4 h-4 text-indigo-600" />
            {copied ? "Link Copied!" : "Share Wishlist"}
          </Button>
        )}
      </div>

      {/* Items Grid */}
      {items.length === 0 ? (
        <div className="text-center py-20 bg-white border border-dashed rounded-3xl p-8 space-y-4 max-w-lg mx-auto">
          <div className="w-16 h-16 bg-red-50 text-red-400 rounded-full flex items-center justify-center mx-auto">
            <Heart className="w-8 h-8 stroke-[1.5]" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Your Wishlist is Empty</h2>
          <p className="text-sm text-gray-500 max-w-sm mx-auto">
            Explore unique creations across categories and save your favorites here.
          </p>
          <Link href="/search" className="inline-block pt-2">
            <Button className="rounded-xl bg-indigo-600 hover:bg-indigo-700">
              Browse Products
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {items.map((item) => {
            const p = item.product;
            if (!p) return null;
            const hasDiscount = p.discounted_price != null && p.discounted_price < p.price;

            return (
              <div
                key={item.id}
                className="group bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-square bg-gray-100 overflow-hidden">
                    {p.thumbnail_url ? (
                      <Image
                        src={p.thumbnail_url}
                        alt={p.title}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-300">
                        <Package className="w-10 h-10" />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id, p.id)}
                      disabled={loadingItemId === item.id}
                      className="absolute top-3 right-3 p-2 bg-white/90 backdrop-blur-xs text-gray-400 hover:text-red-500 rounded-full shadow-xs transition-colors"
                      title="Remove from wishlist"
                    >
                      {loadingItemId === item.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  <div className="p-4 space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                      {p.category}
                    </span>
                    <Link
                      href={`/products/${p.id}`}
                      className="font-bold text-sm text-gray-900 hover:text-indigo-600 line-clamp-1 block"
                    >
                      {p.title}
                    </Link>
                    <div className="flex items-baseline gap-2">
                      <span className="font-extrabold text-sm text-gray-900">
                        ₹{hasDiscount ? p.discounted_price : p.price}
                      </span>
                      {hasDiscount && (
                        <span className="text-xs text-gray-400 line-through">₹{p.price}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="p-4 pt-0">
                  <Button
                    onClick={() => handleAddToCart(item.id, p.id, p.title)}
                    disabled={loadingItemId === item.id}
                    className="w-full rounded-xl bg-gray-900 hover:bg-gray-800 text-xs font-semibold flex items-center justify-center gap-1.5 h-9"
                  >
                    {loadingItemId === item.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <>
                        <ShoppingCart className="w-3.5 h-3.5" />
                        Move to Cart
                      </>
                    )}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
