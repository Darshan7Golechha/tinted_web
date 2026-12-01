"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Package,
  MapPin,
  Clock,
  Gift,
  Truck,
  AlertTriangle,
  ChevronLeft,
  Loader2,
  CheckCircle,
  Copy,
  Check,
  ExternalLink,
  HelpCircle,
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { Order, OrderStatus } from "@/domain/orders/entities/order";
import { ReviewModal } from "@/presentation/components/reviews/ReviewModal";

interface Props {
  order: Order;
  isCancelable: boolean;
  initialReviewedProductIds?: string[];
}

const STATUS_TIMELINE: { status: OrderStatus; label: string; desc: string }[] = [
  { status: "paid", label: "Placed", desc: "Order placed & payment confirmed" },
  { status: "processing", label: "Processing", desc: "Artisan is preparing your order" },
  { status: "shipped", label: "Shipped", desc: "Order handed over to courier" },
  { status: "delivered", label: "Delivered", desc: "Order delivered to destination" },
];

const STATUS_THEMES: Record<string, { text: string; bg: string }> = {
  accepted: { text: "text-amber-700", bg: "bg-amber-100" },
  paid: { text: "text-blue-700", bg: "bg-blue-100" },
  processing: { text: "text-yellow-700", bg: "bg-yellow-100" },
  shipped: { text: "text-purple-700", bg: "bg-purple-100" },
  delivered: { text: "text-green-700", bg: "bg-green-100" },
  completed: { text: "text-emerald-700", bg: "bg-emerald-100" },
  cancelled: { text: "text-red-700", bg: "bg-red-100" },
  return_requested: { text: "text-orange-700", bg: "bg-orange-100" },
  refunded: { text: "text-gray-700", bg: "bg-gray-100" },
};

export default function OrderDetailClient({
  order,
  isCancelable,
  initialReviewedProductIds = [],
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnReason, setReturnReason] = useState<"damaged" | "wrong_item">("damaged");
  const [returnDesc, setReturnDesc] = useState("");
  const [returnImages, setReturnImages] = useState<string[]>(["https://images.unsplash.com/photo-1578271887123-267a26f04fe5"]); // Default product defect mockup image
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(label);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const [reviewedProductIds, setReviewedProductIds] = useState<string[]>(
    initialReviewedProductIds
  );
  const [activeReviewProduct, setActiveReviewProduct] = useState<{
    id: string;
    title: string;
  } | null>(null);

  const handleReturnSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const res = await fetch(`/api/orders/${order.id}/return`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reason: returnReason,
            description: returnDesc,
            images: returnImages,
          }),
        });

        const json = await res.json();
        if (!res.ok) {
          setError(json.error?.message || "Failed to submit return request.");
          return;
        }

        setShowReturnModal(false);
        router.refresh();
      } catch {
        setError("An error occurred. Please try again.");
      }
    });
  };

  // Status mapping
  let currentStatusIndex = STATUS_TIMELINE.findIndex((s) => s.status === order.status);
  if (order.status === "completed") {
    currentStatusIndex = 3; // Index of delivered
  }
  const theme = STATUS_THEMES[order.status] || { text: "text-gray-700", bg: "bg-gray-100" };

  const handleCancelSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelReason.trim()) return;

    setError(null);
    startTransition(async () => {
      try {
        const res = await fetch(`/api/orders/${order.id}/cancel`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: cancelReason }),
        });

        const json = await res.json();
        if (!res.ok) {
          setError(json.error?.message || "Failed to cancel order.");
          return;
        }

        setShowCancelModal(false);
        router.refresh();
      } catch {
        setError("An error occurred. Please try again.");
      }
    });
  };

  const handleMarkDelivered = () => {
    setError(null);
    startTransition(async () => {
      try {
        const res = await fetch(`/api/orders/${order.id}/status`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "delivered" }),
        });

        const json = await res.json();
        if (!res.ok) {
          setError(json.error?.message || "Failed to update order status.");
          return;
        }

        router.refresh();
      } catch {
        setError("Failed to update status.");
      }
    });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      {/* Header Back button */}
      <div className="flex items-center gap-2">
        <Link href="/orders" className="text-gray-500 hover:text-gray-900 transition-colors flex items-center gap-1 text-sm font-medium">
          <ChevronLeft className="w-4 h-4" /> Back to Orders
        </Link>
      </div>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-6">
        <div>
          <h1 className="text-2xl font-bold font-display text-gray-900">
            Order Details
          </h1>
          <p className="text-xs text-gray-400 mt-1 font-mono">ID: {order.id}</p>
        </div>

        <div className="flex items-center gap-3">
          <span className={`px-3 py-1 rounded-full text-xs font-bold ${theme.bg} ${theme.text}`}>
            {order.status.toUpperCase()}
          </span>
          {isCancelable && (
            <Button
              onClick={() => setShowCancelModal(true)}
              variant="outline"
              size="sm"
              className="rounded-xl bg-red-600 hover:bg-red-700 text-white border-transparent hover:bg-red-700/90 hover:text-white"
            >
              Cancel Order
            </Button>
          )}
          {order.status === "shipped" && (
            <Button
              onClick={handleMarkDelivered}
              disabled={isPending}
              size="sm"
              className="rounded-xl bg-green-600 hover:bg-green-700 text-white font-semibold"
            >
              {isPending ? (
                <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Updating...</>
              ) : (
                "Mark as Delivered"
              )}
            </Button>
          )}
          {(order.status === "delivered" || order.status === "completed") && (
            <Button
              onClick={() => setShowReturnModal(true)}
              size="sm"
              className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold"
            >
              Request Return
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Progress Timeline */}
      {order.status !== "cancelled" && order.status !== "refunded" && order.status !== "return_requested" && (
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <h2 className="text-base font-bold text-gray-900 mb-6 flex items-center gap-2">
            <Truck className="w-4.5 h-4.5 text-indigo-500" />
            Tracking Status
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">
            {STATUS_TIMELINE.map((step, idx) => {
              const isCompleted = idx <= currentStatusIndex;
              const isCurrent = idx === currentStatusIndex;

              return (
                <div key={step.status} className="flex md:flex-col items-start gap-4 md:gap-2 relative">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center border text-xs font-bold transition-all duration-300
                      ${isCompleted ? "bg-indigo-600 border-indigo-600 text-white" : "border-gray-200 text-gray-400 bg-white"}`}
                    >
                      {isCompleted ? "✓" : idx + 1}
                    </div>
                  </div>
                  <div>
                    <p className={`text-xs font-bold ${isCurrent ? "text-indigo-600" : isCompleted ? "text-gray-900" : "text-gray-400"}`}>
                      {step.label}
                    </p>
                    <p className="text-[10px] text-gray-400 leading-normal mt-0.5">{step.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {order.status === "cancelled" && (
        <div className="bg-red-50/50 border border-red-100 text-red-900 p-5 rounded-2xl flex gap-3 items-start">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="space-y-1.5 text-sm">
            <h3 className="font-bold">This order was cancelled</h3>
            <p className="text-xs text-red-700 leading-relaxed">
              <strong>Reason:</strong> {order.cancellationReason || "No reason specified."}
            </p>
            {order.cancelledAt && (
              <p suppressHydrationWarning className="text-[10px] text-red-500 font-mono">
                Cancelled on: {order.cancelledAt.toLocaleString()}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Main Order Specs columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Items */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border rounded-2xl p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-gray-900 border-b pb-3 flex items-center gap-2">
              <Package className="w-4.5 h-4.5 text-indigo-500" />
              Order Items
            </h2>
            <div className="divide-y divide-gray-100">
              {order.items?.map((item) => (
                <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                  <div className="flex gap-4">
                    {item.productThumbnailUrl ? (
                      <img
                        src={item.productThumbnailUrl}
                        alt={item.productTitle || "Product thumbnail"}
                        className="w-16 h-16 object-cover rounded-xl border shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 bg-gray-50 border rounded-xl flex items-center justify-center text-gray-400 shrink-0">
                        <Package className="w-8 h-8" />
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        {item.productTitle || `Product ${item.productId}`}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Quantity: <span className="font-medium text-gray-700">{item.quantity}</span> · Unit price: <span className="font-medium text-gray-700">₹{item.unitPrice}</span>
                      </p>
                      {item.variantName && (
                        <p className="text-xxs text-gray-500 mt-1">
                          Variant: <span className="font-medium text-gray-700">{item.variantName}</span>
                        </p>
                      )}
                      
                      {/* Review button */}
                      {(order.status === "delivered" || order.status === "completed") && (
                        <div className="mt-3">
                          {reviewedProductIds.includes(item.productId) ? (
                            <Button
                              disabled
                              size="sm"
                              className="rounded-lg bg-green-50 text-green-700 border border-green-200 disabled:opacity-100 font-semibold px-3 py-1 h-auto text-xs"
                            >
                              Reviewed ✓
                            </Button>
                          ) : (
                            <Button
                              onClick={() =>
                                setActiveReviewProduct({
                                  id: item.productId,
                                  title: item.productTitle || "Product",
                                })
                              }
                              variant="outline"
                              size="sm"
                              className="rounded-lg border-indigo-200 text-indigo-600 hover:bg-indigo-50/50 hover:text-indigo-700 font-semibold px-3 py-1 h-auto text-xs"
                            >
                              Review
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="font-bold text-sm text-gray-900 shrink-0">
                    ₹{item.unitPrice * item.quantity}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Pricing & Delivery info */}
        <div className="space-y-6">
          {/* Shipping Address */}
          <div className="bg-white border rounded-2xl p-6 shadow-sm space-y-3">
            <h3 className="font-bold text-sm text-gray-900 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-indigo-500" /> Shipping Info
            </h3>
            {order.shippingAddress ? (
              <div className="text-xs text-gray-600 leading-relaxed">
                <p className="font-semibold text-gray-900 capitalize">{order.shippingAddress.label}</p>
                <p>{order.shippingAddress.line1}</p>
                {order.shippingAddress.line2 && <p>{order.shippingAddress.line2}</p>}
                <p>{order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode}</p>
              </div>
            ) : (
              <p className="text-xs text-gray-500 leading-normal">
                Address ID Reference: <span className="font-mono text-gray-700">{order.addressId || "N/A"}</span>
              </p>
            )}
          </div>

          {/* Tracking Details Box */}
          {(order.trackingId || order.trackingUrl || order.estimatedDeliveryDate) && (
            <div className="bg-white border rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b pb-3 border-gray-100">
                <h3 className="font-bold text-sm text-purple-950 flex items-center gap-2">
                  <Truck className="w-4 h-4 text-purple-600" /> Live Package Tracking
                </h3>
                {order.estimatedDeliveryDate && (
                  <span suppressHydrationWarning className="text-xxs font-bold bg-purple-50 text-purple-700 border border-purple-200/80 px-2.5 py-1 rounded-full">
                    Est. Delivery: {new Date(order.estimatedDeliveryDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </span>
                )}
              </div>

              {order.trackingId && (
                <div className="bg-purple-50/60 p-3.5 rounded-xl border border-purple-100/80 flex items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-[10px] text-purple-800 font-bold uppercase tracking-wider">Tracking / AWB Number</p>
                    <p className="font-mono font-bold text-gray-900 text-sm truncate">{order.trackingId}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(order.trackingId!, "trackingId")}
                    className="flex items-center gap-1.5 text-xs font-semibold text-purple-700 bg-white hover:bg-purple-50 border border-purple-200 px-3 py-1.5 rounded-lg transition-colors shrink-0 shadow-2xs"
                  >
                    {copiedId === "trackingId" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-purple-600" />}
                    {copiedId === "trackingId" ? "Copied" : "Copy ID"}
                  </button>
                </div>
              )}

              {order.trackingUrl && (
                <a
                  href={order.trackingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs py-2.5 px-4 rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2"
                >
                  <span>Track Package Live</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}

              <div className="bg-gray-50/80 p-3 rounded-xl border border-gray-100 text-xxs text-gray-500 space-y-1">
                <p className="font-semibold text-gray-700 flex items-center gap-1">
                  <HelpCircle className="w-3 h-3 text-gray-400" /> How live tracking works:
                </p>
                <p className="leading-relaxed">
                  Use your Tracking ID above on the courier portal or click "Track Package Live" to view real-time location updates from the shipping provider.
                </p>
              </div>
            </div>
          )}

          {/* Pricing Invoice Summary */}
          <div className="bg-white border rounded-2xl p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-gray-900 border-b pb-2">Price Breakdown</h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-gray-500">
                <span>Items Subtotal</span>
                <span className="font-semibold text-gray-900">
                  ₹{order.totalPrice - order.shippingCost - order.giftWrapCost}
                </span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Shipping cost</span>
                <span className="font-semibold text-gray-900">
                  {order.shippingCost === 0 ? "Free" : `₹${order.shippingCost}`}
                </span>
              </div>
              {order.giftWrapCost > 0 && (
                <div className="flex justify-between text-gray-500">
                  <span>Gift Wrapping</span>
                  <span className="font-semibold text-gray-900">₹{order.giftWrapCost}</span>
                </div>
              )}
              <div className="border-t pt-2.5 flex justify-between text-sm font-bold text-gray-900">
                <span>Grand Total</span>
                <span>₹{order.totalPrice}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Cancellation Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white border rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4 animate-in zoom-in-95 duration-200">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Cancel Order</h3>
              <p className="text-xs text-gray-400 mt-1">
                You can cancel this order for a full refund within 2 hours of placement.
              </p>
            </div>

            <form onSubmit={handleCancelSubmit} className="space-y-3">
              <div>
                <label htmlFor="reason" className="block text-xs font-semibold text-gray-700 mb-1">
                  Reason for cancellation
                </label>
                <textarea
                  id="reason"
                  rows={3}
                  required
                  maxLength={500}
                  placeholder="Tell us why you are cancelling this order (max 500 chars)"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="flex w-full rounded-xl border border-input bg-background px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowCancelModal(false)}
                  size="sm"
                >
                  Close
                </Button>
                <Button
                  type="submit"
                  disabled={isPending || !cancelReason.trim()}
                  size="sm"
                  className="bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold"
                >
                  {isPending ? "Cancelling..." : "Confirm Cancellation"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Review Modal */}
      {activeReviewProduct && (
        <ReviewModal
          productId={activeReviewProduct.id}
          orderId={order.id}
          productTitle={activeReviewProduct.title}
          onSuccess={() => {
            setReviewedProductIds((prev) => [...prev, activeReviewProduct.id]);
          }}
          onClose={() => setActiveReviewProduct(null)}
        />
      )}

      {/* Return Modal */}
      {showReturnModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white border rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4 animate-in zoom-in-95 duration-200">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Request Order Return</h3>
              <p className="text-xs text-gray-400 mt-1">
                Returns must be requested within 3 days of delivery.
              </p>
            </div>

            <form onSubmit={handleReturnSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Reason for return
                </label>
                <select
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value as "damaged" | "wrong_item")}
                  className="flex w-full rounded-xl border border-input bg-background px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                >
                  <option value="damaged">Item Damaged / Defective</option>
                  <option value="wrong_item">Incorrect Item Delivered</option>
                </select>
              </div>

              <div>
                <label htmlFor="returnDesc" className="block text-xs font-semibold text-gray-700 mb-1">
                  Additional Details (optional)
                </label>
                <textarea
                  id="returnDesc"
                  rows={3}
                  maxLength={500}
                  placeholder="Describe the issue in detail..."
                  value={returnDesc}
                  onChange={(e) => setReturnDesc(e.target.value)}
                  className="flex w-full rounded-xl border border-input bg-background px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Evidence Image URL (required for verification)
                </label>
                <input
                  type="text"
                  required
                  value={returnImages[0] || ""}
                  onChange={(e) => setReturnImages([e.target.value])}
                  placeholder="Enter a photo proof URL..."
                  className="flex w-full rounded-xl border border-input bg-background px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowReturnModal(false)}
                  size="sm"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isPending}
                  size="sm"
                  className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold"
                >
                  {isPending ? "Submitting..." : "Submit Return"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
