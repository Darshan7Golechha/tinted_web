"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  ArrowLeft,
  Loader2,
  AlertTriangle,
  Store,
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { CartSummary, CartItemWithProduct } from "@/domain/cart/entities/cart-item";

interface Props {
  initialCart: CartSummary;
}

export default function CartClientPage({ initialCart }: Props) {
  const router = useRouter();
  const [cart, setCart] = useState<CartSummary>(initialCart);
  const [isPending, startTransition] = useTransition();
  const [loadingItemId, setLoadingItemId] = useState<string | null>(null);
  const [isNavigatingCheckout, setIsNavigatingCheckout] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Re-fetch cart summary to sync client state
  const refreshCart = async () => {
    try {
      const res = await fetch("/api/cart");
      if (res.ok) {
        const json = await res.json();
        if (json?.data) {
          setCart(json.data);
        }
      }
    } catch (err) {
      console.error("Failed to sync cart", err);
    }
  };

  const handleQuantityChange = async (item: CartItemWithProduct, newQty: number) => {
    if (newQty < (item.product?.moq ?? 1) || newQty > 99) return;
    setLoadingItemId(item.id);
    setError(null);

    // Optimistic UI update
    setCart((prev) => {
      const updatedItems = prev.items.map((i) =>
        i.id === item.id ? { ...i, quantity: newQty } : i
      );
      // Re-calculate totals locally
      const updatedGroups = prev.sellerGroups.map((group) => {
        const hasItem = group.items.some((i) => i.id === item.id);
        if (!hasItem) return group;

        const nextItems = group.items.map((i) =>
          i.id === item.id ? { ...i, quantity: newQty } : i
        );

        let subtotal = 0;
        let shippingCost = 0;
        nextItems.forEach((i) => {
          if (!i.product) return;
          const variant = i.product.variants?.find((v) => v.id === i.variantId);
          const price = (i.product.discounted_price ?? i.product.price) + (variant?.price_modifier ?? 0);
          subtotal += price * i.quantity;
          const ship = Number(i.product.shipping_cost || 0);
          if (ship > shippingCost) shippingCost = ship;
        });

        return {
          ...group,
          items: nextItems,
          subtotal,
          shippingCost,
          total: subtotal + shippingCost + group.giftWrapCost,
        };
      });

      const totalAmount = updatedGroups.reduce((sum, g) => sum + g.total, 0);
      const totalItems = updatedItems.reduce((sum, i) => sum + (i.isAvailable ? i.quantity : 0), 0);

      return {
        ...prev,
        items: updatedItems,
        sellerGroups: updatedGroups,
        totalItems,
        totalAmount,
      };
    });

    try {
      const res = await fetch(`/api/cart/items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: newQty }),
      });

      if (!res.ok) {
        const json = await res.json();
        setError(json.error?.message || "Failed to update quantity.");
        await refreshCart();
      } else {
        window.dispatchEvent(new CustomEvent("tinted:badge-update", { detail: { type: "cart" } }));
      }
    } catch {
      setError("Failed to communicate with server.");
      await refreshCart();
    } finally {
      setLoadingItemId(null);
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    setLoadingItemId(itemId);
    setError(null);

    // Optimistic UI update: Remove item immediately
    setCart((prev) => {
      const nextItems = prev.items.filter((i) => i.id !== itemId);
      const nextGroups = prev.sellerGroups
        .map((group) => {
          const items = group.items.filter((i) => i.id !== itemId);
          if (items.length === 0) return null;

          let subtotal = 0;
          let shippingCost = 0;
          items.forEach((i) => {
            if (!i.product) return;
            const variant = i.product.variants?.find((v) => v.id === i.variantId);
            const price = (i.product.discounted_price ?? i.product.price) + (variant?.price_modifier ?? 0);
            subtotal += price * i.quantity;
            const ship = Number(i.product.shipping_cost || 0);
            if (ship > shippingCost) shippingCost = ship;
          });

          return {
            ...group,
            items,
            subtotal,
            shippingCost,
            total: subtotal + shippingCost + group.giftWrapCost,
          };
        })
        .filter((g): g is NonNullable<typeof g> => g !== null);

      const totalAmount = nextGroups.reduce((sum, g) => sum + g.total, 0);
      const totalItems = nextItems.reduce((sum, i) => sum + (i.isAvailable ? i.quantity : 0), 0);

      return {
        ...prev,
        items: nextItems,
        sellerGroups: nextGroups,
        totalItems,
        totalAmount,
      };
    });

    try {
      const res = await fetch(`/api/cart/items/${itemId}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json();
        setError(json.error?.message || "Failed to remove item.");
        await refreshCart();
      } else {
        window.dispatchEvent(new CustomEvent("tinted:badge-update", { detail: { type: "cart" } }));
        router.refresh();
      }
    } catch {
      setError("Failed to communicate with server.");
      await refreshCart();
    } finally {
      setLoadingItemId(null);
    }
  };

  const hasStaleItems = cart.items.some((i) => !i.isAvailable);

  if (cart.items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-6">
        <div className="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
          <ShoppingBag className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold font-display text-gray-900">Your Cart is Empty</h1>
          <p className="text-sm text-gray-500 max-w-sm mx-auto">
            Discover beautiful, customized gifts handcrafted by artisans across India.
          </p>
        </div>
        <Button asChild className="rounded-xl px-6 py-5 bg-indigo-600 hover:bg-indigo-700">
          <Link href="/search" className="flex items-center gap-2 mx-auto justify-center">
            Start Exploring <ArrowRight className="w-4 h-4" />
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-8">
        <Button
          variant="outline"
          size="icon"
          onClick={() => router.back()}
          className="rounded-xl border-gray-200 text-gray-600 hover:text-gray-900 shrink-0"
          title="Go back"
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex flex-col gap-0.5">
          <h1 className="text-3xl font-bold font-display text-gray-900 tracking-tight">Shopping Cart</h1>
          <p className="text-sm text-gray-500">
            Review your chosen items before checking out.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {hasStaleItems && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-sm flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <span>
            Some items in your cart are no longer available. Please remove them to proceed to checkout.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cart Items List */}
        <div className="lg:col-span-2 space-y-6">
          <AnimatePresence initial={false}>
            {cart.sellerGroups.map((group) => (
              <motion.div
                key={group.sellerId}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3 }}
                className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden"
              >
                {/* Seller Store Header */}
                <div className="bg-gray-50 px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Store className="w-4 h-4 text-indigo-500" />
                    <Link
                      href={`/shop/${group.storeSlug}`}
                      className="font-semibold text-gray-900 hover:text-indigo-600 transition-colors text-sm hover:underline"
                    >
                      {group.storeName}
                    </Link>
                  </div>
                  <span className="text-xs text-gray-400">Seller Group</span>
                </div>

                {/* Items in Store Group */}
                <div className="divide-y divide-gray-100">
                  {group.items.map((item) => {
                    const product = item.product;
                    const variant = product?.variants?.find((v) => v.id === item.variantId);
                    const itemPrice = product
                      ? (product.discounted_price ?? product.price) + (variant?.price_modifier ?? 0)
                      : 0;

                    return (
                      <div
                        key={item.id}
                        className={`p-5 flex gap-4 ${!item.isAvailable ? "bg-red-50/30" : ""}`}
                      >
                        {/* Thumbnail */}
                        <div className="relative w-20 h-20 rounded-xl bg-gray-100 border border-gray-200 overflow-hidden shrink-0">
                          {product?.thumbnail_url ? (
                            <Image
                              src={product.thumbnail_url}
                              alt={product.title}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-300">
                              <ShoppingBag className="w-6 h-6" />
                            </div>
                          )}
                        </div>

                        {/* Detail Info */}
                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-semibold text-gray-900 text-sm leading-snug truncate">
                                {product ? (
                                  <Link
                                    href={`/products/${product.id}`}
                                    className="hover:text-indigo-600 hover:underline"
                                  >
                                    {product.title}
                                  </Link>
                                ) : (
                                  "Product unavailable"
                                )}
                              </h3>
                              <span className="text-sm font-bold text-gray-900 shrink-0">
                                ₹{itemPrice * item.quantity}
                              </span>
                            </div>

                            {variant && (
                              <p className="text-xs text-gray-500 mt-1">
                                {variant.variant_type}: <span className="font-medium text-gray-700">{variant.variant_name}</span>
                              </p>
                            )}

                            {!item.isAvailable && (
                              <div className="mt-2 text-xs text-red-600 font-medium flex items-center gap-1">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                {item.unavailableReason}
                              </div>
                            )}
                          </div>

                          {/* Controls Row */}
                          {item.isAvailable && (
                            <div className="flex items-center justify-between mt-4">
                              {/* Quantity selection */}
                              <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden bg-white shadow-sm">
                                <button
                                  type="button"
                                  disabled={item.quantity <= (product?.moq ?? 1) || loadingItemId === item.id}
                                  onClick={() => handleQuantityChange(item, item.quantity - 1)}
                                  className="p-1.5 hover:bg-gray-50 disabled:opacity-30 disabled:hover:bg-transparent text-gray-600"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="w-8 text-center text-xs font-semibold text-gray-800">
                                  {loadingItemId === item.id ? (
                                    <Loader2 className="w-3 h-3 animate-spin mx-auto text-gray-400" />
                                  ) : (
                                    item.quantity
                                  )}
                                </span>
                                <button
                                  type="button"
                                  disabled={item.quantity >= 99 || loadingItemId === item.id}
                                  onClick={() => handleQuantityChange(item, item.quantity + 1)}
                                  className="p-1.5 hover:bg-gray-50 disabled:opacity-30 disabled:hover:bg-transparent text-gray-600"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleRemoveItem(item.id)}
                                disabled={loadingItemId === item.id}
                                className="text-gray-400 hover:text-red-500 p-1.5 transition-colors"
                                title="Remove item"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}

                          {!item.isAvailable && (
                            <div className="flex justify-end mt-4">
                              <button
                                type="button"
                                onClick={() => handleRemoveItem(item.id)}
                                disabled={loadingItemId === item.id}
                                className="text-xs text-red-500 font-semibold hover:underline flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Remove Stale Item
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Order Summary Sidebar */}
        <div className="space-y-6">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm sticky top-6 space-y-6">
            <h2 className="text-lg font-bold text-gray-900 border-b pb-3 font-display">Order Summary</h2>

            {/* Calculations */}
            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-gray-500">
                <span>Subtotal ({cart.totalItems} items)</span>
                <span className="font-semibold text-gray-900">
                  ₹{cart.sellerGroups.reduce((sum, g) => sum + g.subtotal, 0)}
                </span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Shipping Cost</span>
                <span className="font-semibold text-gray-900">
                  {cart.sellerGroups.reduce((sum, g) => sum + g.shippingCost, 0) === 0 ? (
                    <span className="text-green-600 font-semibold uppercase text-xs">Free</span>
                  ) : (
                    `₹${cart.sellerGroups.reduce((sum, g) => sum + g.shippingCost, 0)}`
                  )}
                </span>
              </div>
              <div className="border-t pt-3 flex justify-between text-base font-bold text-gray-900">
                <span>Total Estimate</span>
                <span>₹{cart.totalAmount}</span>
              </div>
            </div>

            <Button
              type="button"
              disabled={hasStaleItems || isPending || isNavigatingCheckout}
              onClick={() => {
                if (hasStaleItems || isNavigatingCheckout) return;
                setIsNavigatingCheckout(true);
                window.dispatchEvent(new CustomEvent("tinted:nav-start", { detail: { text: "Preparing checkout..." } }));
                router.push("/checkout");
                setTimeout(() => setIsNavigatingCheckout(false), 5000);
              }}
              className="w-full rounded-xl py-6 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition-colors flex items-center justify-center gap-2"
            >
              {hasStaleItems ? (
                <span>Fix Cart to Checkout</span>
              ) : isNavigatingCheckout ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Preparing Checkout...</>
              ) : (
                <>Proceed to Checkout <ArrowRight className="w-4 h-4" /></>
              )}
            </Button>

            <p className="text-xxs text-gray-400 text-center leading-relaxed">
              By checking out you agree to our Terms of Service. Shipping cost is calculated as the maximum shipping fee per seller group.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
