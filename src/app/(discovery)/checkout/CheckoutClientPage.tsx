"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin,
  Gift,
  AlertTriangle,
  Loader2,
  Plus,
  CheckCircle,
  ChevronRight,
  ChevronDown,
  ShoppingBag,
  Store,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { CartSummary } from "@/domain/cart/entities/cart-item";
import { Address } from "@/domain/cart/entities/address";
import { GiftOptions } from "@/domain/cart/entities/checkout-session";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

interface Props {
  initialCart: CartSummary;
  initialAddresses: Address[];
  bulkQuoteId?: string;
}

export default function CheckoutClientPage({ initialCart, initialAddresses, bulkQuoteId }: Props) {
  const router = useRouter();
  const [cart, setCart] = useState<CartSummary>(initialCart);
  const [addresses, setAddresses] = useState<Address[]>(initialAddresses);
  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    initialAddresses.find((a) => a.isDefault)?.id || initialAddresses[0]?.id || ""
  );

  const [giftOptions, setGiftOptions] = useState<Record<string, GiftOptions>>({});
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressFormError, setAddressFormError] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPending, startTransition] = useTransition();

  const isBusy = isPending || isSubmitting;

  const [newAddress, setNewAddress] = useState({
    label: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    pincode: "",
    isDefault: false,
  });

  const handleGiftToggle = (sellerId: string, enabled: boolean) => {
    setGiftOptions((prev) => {
      const current = prev[sellerId] || { giftMessage: null, giftWrapping: false, noteToSeller: null };
      return {
        ...prev,
        [sellerId]: {
          ...current,
          giftWrapping: enabled,
          // Reset message if disabled
          giftMessage: enabled ? current.giftMessage || "" : null,
        },
      };
    });
  };

  const handleGiftMessageChange = (sellerId: string, message: string) => {
    setGiftOptions((prev) => {
      const current = prev[sellerId] || { giftMessage: null, giftWrapping: false, noteToSeller: null };
      return {
        ...prev,
        [sellerId]: {
          ...current,
          giftMessage: message,
        },
      };
    });
  };

  const handleNoteToSellerChange = (sellerId: string, note: string) => {
    setGiftOptions((prev) => {
      const current = prev[sellerId] || { giftMessage: null, giftWrapping: false, noteToSeller: null };
      return {
        ...prev,
        [sellerId]: {
          ...current,
          noteToSeller: note,
        },
      };
    });
  };

  // Calculates the gift wrap fee dynamically
  const calculateGiftWrapCost = () => {
    let cost = 0;
    cart.sellerGroups.forEach((group) => {
      const opts = giftOptions[group.sellerId];
      if (opts?.giftWrapping && group.giftWrapAvailable) {
        group.items.forEach((item) => {
          if (item.product?.gift_wrap_available) {
            cost += Number(item.product.gift_wrap_price || 0) * item.quantity;
          }
        });
      }
    });
    return cost;
  };

  const subtotal = cart.sellerGroups.reduce((sum, g) => sum + g.subtotal, 0);
  const shippingCost = cart.sellerGroups.reduce((sum, g) => sum + g.shippingCost, 0);
  const giftWrapCost = calculateGiftWrapCost();
  const grandTotal = subtotal + shippingCost + giftWrapCost;

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddressFormError(null);
    startTransition(async () => {
      try {
        const res = await fetch("/api/addresses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newAddress),
        });
        const json = await res.json();
        if (!res.ok) {
          setAddressFormError(json.error?.message || "Failed to add address.");
          return;
        }

        const added = json.data;
        setAddresses((prev) => [...prev, added]);
        setSelectedAddressId(added.id);
        setShowAddressForm(false);
        setNewAddress({
          label: "",
          line1: "",
          line2: "",
          city: "",
          state: "",
          pincode: "",
          isDefault: false,
        });
      } catch {
        setAddressFormError("Failed to add address.");
      }
    });
  };

  const handleCheckoutSubmit = () => {
    if (!selectedAddressId || isSubmitting) {
      if (!selectedAddressId) setCheckoutError("Please select a delivery address.");
      return;
    }

    setCheckoutError(null);
    setIsSubmitting(true);

    startTransition(async () => {
      try {
        if (bulkQuoteId) {
          const res = await fetch(`/api/bulk-quotes/${bulkQuoteId}/checkout`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ address_id: selectedAddressId }),
          });

          const json = await res.json();
          if (!res.ok) {
            setCheckoutError(json.error?.message || "Failed to complete bulk order checkout.");
            setIsSubmitting(false);
            return;
          }

          window.dispatchEvent(new CustomEvent("tinted:badge-update", { detail: { type: "cart" } }));
          window.dispatchEvent(
            new CustomEvent("tinted:toast", {
              detail: {
                type: "success",
                title: "Bulk Order Placed!",
                message: "Your bulk order has been placed successfully.",
              },
            })
          );

          setOrderPlaced(true);
          return;
        }

        // 1. Create checkout session
        const res = await fetch("/api/checkout/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            address_id: selectedAddressId,
            gift_options: giftOptions,
          }),
        });

        const json = await res.json();
        if (!res.ok) {
          setCheckoutError(json.error?.message || "Failed to initialize checkout.");
          setIsSubmitting(false);
          return;
        }

        const session = json.data;

        // 2. Create Razorpay order
        const payOrderRes = await fetch("/api/payments/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ checkout_session_id: session.id }),
        });

        const payOrderJson = await payOrderRes.json();
        if (!payOrderRes.ok) {
          setCheckoutError(payOrderJson.error?.message || "Failed to create payment order.");
          setIsSubmitting(false);
          return;
        }

        const { razorpay_order_id, amount_paise, currency, key_id } = payOrderJson.data;

        if (typeof window.Razorpay === "undefined") {
          setCheckoutError("Razorpay SDK is not loaded. Please wait a moment and try again.");
          setIsSubmitting(false);
          return;
        }

        // 3. Open Razorpay modal
        const options = {
          key: key_id,
          amount: amount_paise,
          currency: currency,
          name: "Tinted Marketplace",
          description: "Order Purchase",
          order_id: razorpay_order_id,
          handler: async function (response: any) {
            // 4. Complete checkout and place orders
            try {
              setIsSubmitting(true);
              const completeRes = await fetch("/api/checkout/complete", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  checkout_session_id: session.id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                }),
              });

              const completeJson = await completeRes.json();
              if (!completeRes.ok) {
                setCheckoutError(completeJson.error?.message || "Failed to finalize order placement.");
                setIsSubmitting(false);
                return;
              }

              // Trigger cart badge count update & set orderPlaced state
              window.dispatchEvent(new CustomEvent("tinted:badge-update", { detail: { type: "cart" } }));
              window.dispatchEvent(
                new CustomEvent("tinted:toast", {
                  detail: {
                    type: "success",
                    title: "Order Placed!",
                    message: "Your order has been placed successfully.",
                  },
                })
              );

              setOrderPlaced(true);
            } catch {
              setCheckoutError("Failed to verify payment and complete order.");
              setIsSubmitting(false);
            }
          },
          prefill: {
            name: "Buyer",
            email: "buyer@example.com",
          },
          theme: {
            color: "#e2664f",
          },
          modal: {
            ondismiss: function () {
              setCheckoutError("Payment was cancelled. You can try again.");
              setIsSubmitting(false);
            }
          }
        };

        const rzp = new window.Razorpay(options);
        rzp.open();
      } catch {
        setCheckoutError("An error occurred during checkout. Please try again.");
        setIsSubmitting(false);
      }
    });
  };

  if (orderPlaced) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center space-y-8 animate-in fade-in zoom-in-95 duration-300">
        {/* Badge & Icon */}
        <div className="space-y-4">
          <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border-4 border-emerald-100/60 relative shadow-xs">
            <CheckCircle className="w-10 h-10 stroke-[2]" />
            <div className="absolute -top-1 -right-1 w-6 h-6 bg-amber-400 text-white rounded-full flex items-center justify-center shadow-xs">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-widest text-emerald-700 bg-emerald-100/80 px-4 py-1.5 rounded-full border border-emerald-200 inline-block">
              ✓ ORDER PLACED
            </span>
            <h1 className="text-3xl md:text-4xl font-bold font-display text-gray-900 tracking-tight">
              Your Order Has Been Confirmed!
            </h1>
            <p className="text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
              Thank you for supporting master artisans. Your order has been placed and sent to the artisan team for preparation.
            </p>
          </div>
        </div>

        {/* Order Details Card */}
        <div className="bg-white border border-gray-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 text-left max-w-lg mx-auto">
          <div className="flex items-center justify-between border-b pb-4 border-gray-100">
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Total Amount Paid</p>
              <p className="text-2xl font-black text-gray-900 font-display mt-0.5">₹{grandTotal}</p>
            </div>
            <span className="text-xs font-bold bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full border border-emerald-200/80">
              Payment Successful
            </span>
          </div>

          {/* Direct Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <Link href="/orders" className="w-full">
              <Button className="w-full py-6 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md">
                <ShoppingBag className="w-4 h-4" />
                View My Orders
              </Button>
            </Link>
            <Link href="/" className="w-full">
              <Button variant="outline" className="w-full py-6 rounded-xl text-gray-700 font-semibold text-xs border-gray-200 hover:bg-gray-50">
                Continue Shopping
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex flex-col gap-1 mb-8">
        <h1 className="text-3xl font-bold font-display text-gray-900 tracking-tight">Checkout</h1>
        <p className="text-sm text-gray-500">Provide shipping information and review order specs.</p>
      </div>

      {checkoutError && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{checkoutError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Billing / Shipping / Gifting panels */}
        <div className="lg:col-span-2 space-y-8">
          {/* Shipping Address Selection */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-bold font-display text-gray-900 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-indigo-500" />
                Shipping Address
              </h2>
              {addresses.length < 4 && !showAddressForm && (
                <button
                  type="button"
                  onClick={() => setShowAddressForm(true)}
                  className="text-xs text-indigo-600 font-semibold hover:underline flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add New Address
                </button>
              )}
            </div>

            {/* Address List */}
            {!showAddressForm ? (
              addresses.length === 0 ? (
                <div className="text-center py-6 border-2 border-dashed border-gray-200 rounded-xl space-y-3">
                  <p className="text-sm text-gray-400">No addresses saved yet.</p>
                  <Button
                    type="button"
                    onClick={() => setShowAddressForm(true)}
                    variant="outline"
                    size="sm"
                  >
                    Add Address
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {addresses.map((addr) => (
                    <label
                      key={addr.id}
                      className={`
                        relative border rounded-xl p-4 flex flex-col justify-between cursor-pointer transition-all duration-200
                        ${selectedAddressId === addr.id ? "border-indigo-600 ring-2 ring-indigo-50 bg-indigo-50/10" : "border-gray-200 hover:border-gray-300"}
                      `}
                    >
                      <input
                        type="radio"
                        name="shippingAddress"
                        value={addr.id}
                        checked={selectedAddressId === addr.id}
                        onChange={() => setSelectedAddressId(addr.id)}
                        className="absolute top-4 right-4 text-indigo-600 focus:ring-indigo-500"
                      />
                      <div className="pr-6 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-sm text-gray-900 capitalize">{addr.label}</span>
                          {addr.isDefault && (
                            <span className="text-[10px] font-bold bg-indigo-100 text-indigo-800 px-1.5 py-0.5 rounded">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 leading-normal mt-1">
                          {addr.line1}
                          {addr.line2 && `, ${addr.line2}`}
                          <br />
                          {addr.city}, {addr.state} - {addr.pincode}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
              )
            ) : (
              /* Inline Address Form */
              <form onSubmit={handleAddAddress} className="space-y-4 border border-gray-100 bg-gray-50/50 p-5 rounded-xl">
                {addressFormError && (
                  <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded-lg border border-red-200">
                    {addressFormError}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="label">Label (e.g. Home, Work)</Label>
                    <Input
                      id="label"
                      required
                      placeholder="Home"
                      value={newAddress.label}
                      onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                      className="bg-white mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="pincode">Pincode</Label>
                    <Input
                      id="pincode"
                      required
                      maxLength={6}
                      placeholder="400001"
                      value={newAddress.pincode}
                      onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value })}
                      className="bg-white mt-1"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="line1">Address line 1</Label>
                  <Input
                    id="line1"
                    required
                    placeholder="Street Address, P.O. Box"
                    value={newAddress.line1}
                    onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })}
                    className="bg-white mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="line2">Address line 2 (optional)</Label>
                  <Input
                    id="line2"
                    placeholder="Apartment, Suite, Unit"
                    value={newAddress.line2}
                    onChange={(e) => setNewAddress({ ...newAddress, line2: e.target.value })}
                    className="bg-white mt-1"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      required
                      placeholder="Mumbai"
                      value={newAddress.city}
                      onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                      className="bg-white mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="state">State</Label>
                    <Input
                      id="state"
                      required
                      placeholder="Maharashtra"
                      value={newAddress.state}
                      onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                      className="bg-white mt-1"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="isDefault"
                    checked={newAddress.isDefault}
                    onChange={(e) => setNewAddress({ ...newAddress, isDefault: e.target.checked })}
                    className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <label htmlFor="isDefault" className="text-xs font-semibold text-gray-700 cursor-pointer">
                    Set as default shipping address
                  </label>
                </div>

                <div className="flex items-center gap-2 pt-2 justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setShowAddressForm(false)}
                    size="sm"
                  >
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" className="bg-indigo-600 hover:bg-indigo-700" disabled={isPending}>
                    {isPending ? "Saving..." : "Save Address"}
                  </Button>
                </div>
              </form>
            )}
          </div>

          {/* Gifting & Personalisation Options per Store */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold font-display text-gray-900 flex items-center gap-2">
              <Gift className="w-5 h-5 text-indigo-500" />
              Gift options & Gifting notes
            </h2>

            {cart.sellerGroups.map((group) => {
              const options = giftOptions[group.sellerId] || {
                giftMessage: null,
                giftWrapping: false,
                noteToSeller: null,
              };

              return (
                <div
                  key={group.sellerId}
                  className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4"
                >
                  <div className="flex items-center gap-2 border-b pb-3 border-gray-100">
                    <Store className="w-4 h-4 text-indigo-500" />
                    <span className="font-semibold text-sm text-gray-900">{group.storeName}</span>
                  </div>

                  {/* Gift Wrapping checkbox (Conditional) */}
                  {group.giftWrapAvailable ? (
                    <div className="space-y-3">
                      <div className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          id={`wrap_${group.sellerId}`}
                          checked={options.giftWrapping}
                          onChange={(e) => handleGiftToggle(group.sellerId, e.target.checked)}
                          className="mt-0.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <div>
                          <label
                            htmlFor={`wrap_${group.sellerId}`}
                            className="text-xs font-semibold text-gray-700 cursor-pointer"
                          >
                            Add gift wrapping for this seller group
                          </label>
                          <p className="text-[10px] text-gray-400">
                            Available for items in this store. Prices are specified per-item.
                          </p>
                        </div>
                      </div>

                      {/* Gift Message Input */}
                      {options.giftWrapping && (
                        <div className="space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
                          <Label htmlFor={`msg_${group.sellerId}`}>Gift Message</Label>
                          <textarea
                            id={`msg_${group.sellerId}`}
                            maxLength={200}
                            rows={3}
                            placeholder="Enter a message to be included with the gift (max 200 chars)"
                            value={options.giftMessage || ""}
                            onChange={(e) => handleGiftMessageChange(group.sellerId, e.target.value)}
                            className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-xs
                                       focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 resize-none"
                          />
                          <p className="text-[10px] text-gray-400 text-right">
                            {(options.giftMessage || "").length}/200
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xxs text-gray-400 italic">Gift wrapping not available for this seller.</p>
                  )}

                  {/* Note to Seller */}
                  <div className="space-y-1.5">
                    <Label htmlFor={`note_${group.sellerId}`}>Note to seller</Label>
                    <textarea
                      id={`note_${group.sellerId}`}
                      maxLength={300}
                      rows={2}
                      placeholder="Special instructions or requests for the artisan (max 300 chars)"
                      value={options.noteToSeller || ""}
                      onChange={(e) => handleNoteToSellerChange(group.sellerId, e.target.value)}
                      className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-xs
                                 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 resize-none"
                    />
                    <p className="text-[10px] text-gray-400 text-right">
                      {(options.noteToSeller || "").length}/300
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Price specs sidebar summary */}
        <div>
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm sticky top-6 space-y-6">
            <h2 className="text-lg font-bold text-gray-900 border-b pb-3 font-display">Checkout Summary</h2>

            {/* Items preview list */}
            <div className="space-y-3 max-h-48 overflow-y-auto pr-1 text-xs divide-y divide-gray-100">
              {cart.items.map((item) => {
                const variant = item.product?.variants?.find((v) => v.id === item.variantId);
                const itemPrice = item.product
                  ? (item.product.discounted_price ?? item.product.price) + (variant?.price_modifier ?? 0)
                  : 0;

                return (
                  <div key={item.id} className="flex gap-2.5 pt-2.5 first:pt-0">
                    <div className="relative w-8 h-8 rounded bg-gray-50 border border-gray-200 overflow-hidden shrink-0">
                      {item.product?.thumbnail_url && (
                        <Image
                          src={item.product.thumbnail_url}
                          alt={item.product.title}
                          fill
                          className="object-cover"
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-800 truncate leading-snug">
                        {item.product?.title}
                      </p>
                      <p className="text-xxs text-gray-400">
                        Qty: {item.quantity} {variant && `· ${variant.variant_name}`}
                      </p>
                    </div>
                    <span className="font-bold text-gray-700">₹{itemPrice * item.quantity}</span>
                  </div>
                );
              })}
            </div>

            {/* Cost Specifications */}
            <div className="space-y-3 text-sm border-t pt-4">
              <div className="flex justify-between text-gray-500">
                <span>Subtotal</span>
                <span className="font-semibold text-gray-900">₹{subtotal}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Shipping Cost</span>
                <span className="font-semibold text-gray-900">
                  {shippingCost === 0 ? (
                    <span className="text-green-600 font-semibold uppercase text-xs">Free</span>
                  ) : (
                    `₹${shippingCost}`
                  )}
                </span>
              </div>
              {giftWrapCost > 0 && (
                <div className="flex justify-between text-gray-500 animate-in fade-in duration-200">
                  <span>Gift Wrapping</span>
                  <span className="font-semibold text-gray-900">₹{giftWrapCost}</span>
                </div>
              )}
              <div className="border-t pt-3 flex justify-between text-base font-bold text-gray-900">
                <span>Grand Total</span>
                <span>₹{grandTotal}</span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="space-y-2">
              <Button
                type="button"
                disabled={!selectedAddressId || isBusy}
                onClick={handleCheckoutSubmit}
                className="w-full rounded-xl py-6 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition-colors flex items-center justify-center gap-2"
              >
                {isBusy ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Processing Payment...</>
                ) : (
                  <>Place Order & Pay <ArrowRight className="w-4 h-4" /></>
                )}
              </Button>
              <Button asChild variant="ghost" className="w-full text-xs text-gray-500 hover:underline">
                <Link href="/cart">Back to Cart</Link>
              </Button>
            </div>

            <p className="text-xxs text-gray-400 text-center leading-relaxed">
              Upon clicking, we snapshot prices and initialize a secure payment token. Checkout sessions expire in 30 minutes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
