"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShoppingCart,
  Loader2,
  Inbox,
  AlertCircle,
  Check,
  Heart,
  Gift,
  ArrowLeft,
} from "lucide-react";
import { Wishlist } from "@/domain/wishlist/entities/Wishlist";
import { WishlistItem } from "@/domain/wishlist/entities/WishlistItem";
import { Button } from "@/presentation/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";

interface GiftListClientProps {
  wishlist: Wishlist;
  items: WishlistItem[];
}

export default function GiftListClient({ wishlist, items: initialItems }: GiftListClientProps) {
  const router = useRouter();
  const [items, setItems] = useState<WishlistItem[]>(initialItems);
  const [addingItemId, setAddingItemId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleAddToCart = async (productId: string) => {
    try {
      setAddingItemId(productId);
      setErrorMsg(null);
      setSuccessMsg(null);

      // Check if user is logged in
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: 1 }),
      });

      const json = await res.json();
      if (res.status === 401) {
        // Redirect to login if unauthorized
        window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`;
        return;
      }

      if (!res.ok) {
        throw new Error(json.error || "Failed to add item to cart.");
      }

      setSuccessMsg("Item successfully added to your cart!");
      window.dispatchEvent(new CustomEvent("tinted:badge-update", { detail: { type: "cart" } }));
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setAddingItemId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header breadcrumb & Back Button */}
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          onClick={() => router.back()}
          className="h-8 w-8 rounded-xl border-slate-200 text-slate-600 hover:text-slate-900"
          title="Go back"
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Public Share Page</span>
          <span className="text-xs text-slate-300">/</span>
          <span className="text-xs font-bold text-slate-900">{wishlist.name}</span>
        </div>
      </div>

      {/* Header Info Panel */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 h-40 w-40 bg-indigo-50/30 rounded-full blur-3xl -z-10" />
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-2xl bg-indigo-50 flex items-center justify-center border border-indigo-100 flex-shrink-0">
            <Gift className="h-6 w-6 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-display">
              {wishlist.name}
            </h1>
            <p className="text-sm text-slate-500 mt-1 leading-relaxed">
              Welcome! You have been shared this public gift list. You can view all items and purchase them directly below.
            </p>
          </div>
        </div>
      </div>

      {/* Feedback Alerts */}
      <AnimatePresence>
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-center gap-3 text-red-800 text-xs font-medium"
          >
            <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
            <span>{errorMsg}</span>
          </motion.div>
        )}
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center gap-3 text-emerald-800 text-xs font-medium"
          >
            <Check className="h-4 w-4 text-emerald-600 flex-shrink-0" />
            <span>{successMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Products list */}
      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-slate-100 shadow-sm text-slate-400">
          <Inbox className="h-12 w-12 mb-4 stroke-[1.2]" />
          <p className="text-sm font-medium">This gift list has no items yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {items.map((item) => {
            const p = item.product;
            if (!p) return null;

            return (
              <div
                key={item.id}
                className="bg-white rounded-3xl border border-slate-100 overflow-hidden flex flex-col justify-between hover:shadow-lg hover:border-slate-200 transition-all duration-300 group"
              >
                <Link href={`/products/${p.id}`} className="block relative">
                  <div className="aspect-square bg-slate-50 relative overflow-hidden flex items-center justify-center">
                    {p.images && p.images[0] ? (
                      <img
                        src={p.images[0]}
                        alt={p.name}
                        className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <Inbox className="h-10 w-10 text-slate-300" />
                    )}
                    {!p.isAvailable && (
                      <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center">
                        <span className="text-white text-xs font-bold bg-red-600 px-3 py-1 rounded-full uppercase tracking-wider">
                          Unavailable
                        </span>
                      </div>
                    )}
                  </div>
                </Link>

                {/* Body details */}
                <div className="p-5 flex-grow flex flex-col justify-between gap-4">
                  <div>
                    <Link href={`/products/${p.id}`} className="font-semibold text-slate-900 text-sm hover:text-indigo-600 block line-clamp-1">
                      {p.name}
                    </Link>
                    <p className="text-sm font-bold text-indigo-600 mt-1">₹{p.price}</p>
                  </div>

                  <Button
                    onClick={() => handleAddToCart(p.id)}
                    disabled={!p.isAvailable || addingItemId === p.id}
                    className="w-full bg-slate-950 hover:bg-slate-900 text-white rounded-xl text-xs py-2 flex items-center justify-center gap-2 h-9"
                  >
                    {addingItemId === p.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ShoppingCart className="h-3.5 w-3.5" />
                    )}
                    Buy Now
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
