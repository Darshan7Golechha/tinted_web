"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ShoppingCart, MessageSquare, Bell, Loader2, Minus, Plus, Gift, AlertTriangle } from "lucide-react";
import { notifyMeAction } from "@/app/dashboard/products/actions";

interface Variant {
  id: string;
  variant_type: string;
  variant_name: string;
  price_modifier: number;
  stock_status: string;
}

interface Props {
  productId:                    string;
  productType:                  string;
  stockStatus:                  string;
  basePrice:                    number;
  discountedPrice:              number | null;
  moq:                          number;
  variants:                     Variant[];
  giftWrapAvailable:            boolean;
  giftWrapPrice:                number | null;
  personalisationInstructions:  string | null;
  isAuthenticated:              boolean;
  userEmail:                    string;
}

export default function AddToCartSection({
  productId, productType, stockStatus, basePrice, discountedPrice,
  moq, variants, giftWrapAvailable, giftWrapPrice,
  personalisationInstructions, isAuthenticated, userEmail,
}: Props) {
  const router = useRouter();
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(
    variants.length > 0 ? variants[0] : null
  );
  const [qty, setQty] = useState(moq);
  const [giftWrap, setGiftWrap] = useState(false);
  const [notifyEmail, setNotifyEmail] = useState(userEmail);
  const [notifyDone, setNotifyDone] = useState(false);
  const [notifyLoading, setNotifyLoading] = useState(false);
  const [personalisationText, setPersonalisationText] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Effective price including selected variant modifier
  const effectiveBase = discountedPrice ?? basePrice;
  const variantModifier = selectedVariant?.price_modifier ?? 0;
  const unitPrice = effectiveBase + variantModifier;
  const giftWrapTotal = giftWrap ? (giftWrapPrice ?? 0) : 0;
  const totalPrice = unitPrice * qty + giftWrapTotal;

  // Determine effective stock status
  const effectiveStock = selectedVariant?.stock_status ?? stockStatus;
  const isOutOfStock    = effectiveStock === "out_of_stock";
  const isMTO           = productType === "made_to_order" || effectiveStock === "made_to_order";

  async function handleNotifyMe() {
    if (!notifyEmail) return;
    setNotifyLoading(true);
    await notifyMeAction(productId, notifyEmail);
    setNotifyLoading(false);
    setNotifyDone(true);
  }

  // ── Out of stock: Notify Me ────────────────────────────────────────────────
  if (isOutOfStock) {
    return (
      <div className="space-y-4">
        <div className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-600">
          This item is currently out of stock.
        </div>
        {notifyDone ? (
          <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-sm text-green-800 font-medium">
            ✓ We'll email you when it's back in stock.
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-sm font-medium text-gray-700">Get notified when available:</p>
            <div className="flex gap-2">
              <input
                type="email"
                value={notifyEmail}
                onChange={(e) => setNotifyEmail(e.target.value)}
                placeholder="your@email.com"
                className="flex-1 rounded-xl border border-gray-200 px-3 py-2.5 text-sm
                           focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                onClick={handleNotifyMe}
                disabled={notifyLoading || !notifyEmail}
                className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2.5
                           rounded-xl text-sm font-medium hover:bg-indigo-700
                           disabled:opacity-50 transition-colors"
              >
                {notifyLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Bell className="w-4 h-4" />
                )}
                Notify Me
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── Made to Order: Request Custom Order ───────────────────────────────────
  if (isMTO) {
    return (
      <div className="space-y-4">
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-3 text-sm text-indigo-800">
          This is a made-to-order item. Contact the seller to discuss your requirements and timeline.
        </div>
        <Link
          href={isAuthenticated ? `/messages` : `/login?redirect=/products/${productId}`}
          className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white
                     py-3.5 rounded-xl font-semibold hover:bg-indigo-700 transition-colors"
        >
          <MessageSquare className="w-4 h-4" />
          Request Custom Order
        </Link>
      </div>
    );
  }

  // ── In stock: Add to Cart ─────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {/* Variant selector */}
      {variants.length > 0 && (
        <div>
          <p className="text-sm font-semibold text-gray-700 mb-2">
            {variants[0].variant_type}
          </p>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedVariant(v)}
                disabled={v.stock_status === "out_of_stock"}
                className={`
                  px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors
                  ${v.stock_status === "out_of_stock"
                    ? "border-gray-200 text-gray-300 cursor-not-allowed line-through"
                    : selectedVariant?.id === v.id
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-gray-200 text-gray-700 hover:border-indigo-400"}
                `}
              >
                {v.variant_name}
                {v.price_modifier !== 0 && (
                  <span className="ml-1 text-xs opacity-70">
                    {v.price_modifier > 0 ? "+" : ""}₹{v.price_modifier}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Personalisation */}
      {personalisationInstructions && (
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            Personalisation
          </label>
          <p className="text-xs text-gray-500 mb-2">{personalisationInstructions}</p>
          <textarea
            rows={2}
            value={personalisationText}
            onChange={(e) => setPersonalisationText(e.target.value)}
            placeholder="Enter your personalisation details…"
            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm
                       focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
          />
        </div>
      )}

      {/* Gift wrap */}
      {giftWrapAvailable && (
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={giftWrap}
            onChange={(e) => setGiftWrap(e.target.checked)}
            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <div className="flex items-center gap-2 text-sm text-gray-700">
            <Gift className="w-4 h-4 text-indigo-500" />
            Add gift wrapping
            {giftWrapPrice != null && (
              <span className="text-gray-400">
                {giftWrapPrice === 0 ? "(free)" : `(+₹${giftWrapPrice})`}
              </span>
            )}
          </div>
        </label>
      )}

      {/* Quantity */}
      <div className="flex items-center gap-4">
        <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(moq, q - 1))}
            className="px-3 py-2.5 hover:bg-gray-50 transition-colors text-gray-600"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="px-4 py-2.5 text-sm font-semibold text-gray-900 min-w-[40px] text-center">
            {qty}
          </span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(99, q + 1))}
            className="px-3 py-2.5 hover:bg-gray-50 transition-colors text-gray-600"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        <span className="text-sm text-gray-500">
          Total: <strong className="text-gray-900">₹{totalPrice.toFixed(2)}</strong>
        </span>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Add to cart */}
      <button
        type="button"
        disabled={isAdding}
        onClick={async () => {
          if (!isAuthenticated) {
            window.location.href = `/login?redirect=/products/${productId}`;
            return;
          }
          setIsAdding(true);
          setError(null);
          try {
            const res = await fetch("/api/cart", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                product_id: productId,
                variant_id: selectedVariant?.id || null,
                quantity: qty,
              }),
            });
            const json = await res.json();
            if (!res.ok) {
              setError(json.error?.message || "Failed to add to cart.");
            } else {
              window.dispatchEvent(new CustomEvent("tinted:badge-update", { detail: { type: "cart" } }));
              router.push("/cart");
              router.refresh();
            }
          } catch {
            setError("Failed to add product to cart. Please try again.");
          } finally {
            setIsAdding(false);
          }
        }}
        className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white
                   py-3.5 rounded-xl font-semibold hover:bg-indigo-700 transition-colors
                   shadow-lg shadow-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isAdding ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <ShoppingCart className="w-4 h-4" />
        )}
        {isAuthenticated ? (isAdding ? "Adding..." : "Add to Cart") : "Sign in to buy"}
      </button>
    </div>
  );
}
