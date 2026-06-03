"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Package,
  MapPin,
  Clock,
  Gift,
  AlertTriangle,
  Loader2,
  CheckCircle,
  Sparkles,
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { Order, OrderStatus } from "@/domain/orders/entities/order";
import { CustomRequest } from "@/domain/orders/entities/custom-request";

interface Props {
  initialOrders: Order[];
  initialCustomRequests?: CustomRequest[];
  isVerified?: boolean;
  sellerId?: string;
}

const STATUS_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: "all", label: "All Orders" },
  { value: "paid", label: "New" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];

export default function SellerOrdersClient({
  initialOrders,
  initialCustomRequests = [],
  isVerified = false,
  sellerId = "",
}: Props) {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [customRequests, setCustomRequests] = useState<CustomRequest[]>(initialCustomRequests);
  const [activeTab, setActiveTab] = useState<"orders" | "broadcasts">("orders");
  const [filter, setFilter] = useState("all");
  const [isPending, startTransition] = useTransition();

  const [shippingOrderId, setShippingOrderId] = useState<string | null>(null);
  const [trackingUrl, setTrackingUrl] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [respondingId, setRespondingId] = useState<string | null>(null);

  useEffect(() => {
    setOrders(initialOrders);
    setCustomRequests(initialCustomRequests);
  }, [initialOrders, initialCustomRequests]);

  const handleStatusChange = (orderId: string, nextStatus: OrderStatus) => {
    setError(null);
    startTransition(async () => {
      try {
        const body: any = { status: nextStatus };
        if (nextStatus === "shipped") {
          if (!trackingUrl.trim()) {
            setError("Tracking URL is required to ship.");
            return;
          }
          body.tracking_url = trackingUrl;
          if (deliveryDate) {
            body.estimated_delivery_date = new Date(deliveryDate).toISOString();
          }
        }

        const res = await fetch(`/api/orders/${orderId}/status`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        const json = await res.json();
        if (!res.ok) {
          setError(json.error?.message || "Failed to update order status.");
          return;
        }

        setOrders((prevOrders) =>
          prevOrders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status: nextStatus,
                  trackingUrl: body.tracking_url !== undefined ? body.tracking_url : o.trackingUrl,
                  estimatedDeliveryDate: body.estimated_delivery_date !== undefined
                    ? new Date(body.estimated_delivery_date)
                    : o.estimatedDeliveryDate,
                }
              : o
          )
        );

        setShippingOrderId(null);
        setTrackingUrl("");
        setDeliveryDate("");
        router.refresh();
      } catch {
        setError("An error occurred. Please try again.");
      }
    });
  };

  const handleRespondToRequest = async (requestId: string) => {
    if (!isVerified) return;
    setError(null);
    setRespondingId(requestId);

    try {
      const res = await fetch(`/api/custom-requests/${requestId}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error?.message || "Failed to respond to request.");
        return;
      }

      setCustomRequests((prev) =>
        prev.map((req) =>
          req.id === requestId
            ? {
                ...req,
                responseCount: req.responseCount + 1,
                respondedSellerIds: [...(req.respondedSellerIds || []), sellerId],
              }
            : req
        )
      );
    } catch {
      setError("An error occurred while responding.");
    } finally {
      setRespondingId(null);
    }
  };

  const filteredOrders = filter === "all"
    ? orders
    : orders.filter((o) => o.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display text-gray-900">Manage Store Orders</h1>
          <p className="text-xs text-gray-500 mt-1">Fulfill incoming order purchases and manage custom requests broadcasts.</p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-gray-100">
        <button
          onClick={() => setActiveTab("orders")}
          className={`py-2.5 px-5 text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
            activeTab === "orders"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-gray-400 hover:text-gray-650"
          }`}
        >
          Direct Orders ({orders.length})
        </button>
        <button
          onClick={() => setActiveTab("broadcasts")}
          className={`py-2.5 px-5 text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
            activeTab === "broadcasts"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-gray-400 hover:text-gray-655"
          }`}
        >
          Custom Request Broadcasts ({customRequests.length})
        </button>
      </div>

      {/* Direct Orders Tab Panel */}
      {activeTab === "orders" && (
        <div className="space-y-6">
          {/* Filter Dropdown */}
          <div className="flex items-center gap-2 border-b pb-4 border-gray-100">
            <label htmlFor="statusFilter" className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Filter Status:
            </label>
            <select
              id="statusFilter"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
            >
              {STATUS_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="text-center py-20 border-2 border-dashed border-gray-100 rounded-2xl p-6 bg-white space-y-4">
              <div className="w-12 h-12 bg-gray-50 text-gray-300 rounded-full flex items-center justify-center mx-auto">
                <Package className="w-6 h-6" />
              </div>
              <p className="text-sm text-gray-400">No orders found matching this filter.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {filteredOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-gray-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow overflow-hidden"
                >
                  {/* Header card */}
                  <div className="bg-gray-50/50 px-6 py-4 border-b border-gray-100 flex flex-wrap justify-between items-center gap-4">
                    <div className="space-y-1">
                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Order ID Reference</p>
                      <p className="text-xs font-mono text-gray-700 font-bold">{order.id}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span suppressHydrationWarning className="text-xs text-gray-400 flex items-center gap-1 font-medium">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(order.createdAt).toLocaleDateString()}
                      </span>
                      <span className="text-xs text-gray-400 font-bold">|</span>
                      <span className="text-sm font-bold text-gray-900">Total: ₹{order.totalPrice}</span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Items & details */}
                    <div className="lg:col-span-2 space-y-4">
                      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Items ordered</h4>
                      <div className="space-y-3">
                        {order.items?.map((item) => (
                          <div key={item.id} className="text-sm text-gray-800 flex items-start justify-between gap-4">
                            <div className="flex gap-3">
                              {item.productThumbnailUrl ? (
                                <img
                                  src={item.productThumbnailUrl}
                                  alt={item.productTitle || "Product thumbnail"}
                                  className="w-12 h-12 object-cover rounded-lg border shrink-0"
                                />
                              ) : (
                                <div className="w-12 h-12 bg-gray-50 border rounded-lg flex items-center justify-center text-gray-400 shrink-0">
                                  <Package className="w-6 h-6" />
                                </div>
                              )}
                              <div>
                                <p className="font-semibold text-gray-900 leading-snug">
                                  {item.productTitle || `Product ${item.productId}`}
                                </p>
                                <p className="text-xs text-gray-500 mt-0.5 font-medium">
                                  Qty: {item.quantity} · Price: ₹{item.unitPrice}
                                </p>
                                {item.variantName && (
                                  <p className="text-xxs text-gray-400 mt-0.5">
                                    Variant: {item.variantName}
                                  </p>
                                )}
                              </div>
                            </div>
                            <span className="font-bold text-gray-900 shrink-0">
                              ₹{item.unitPrice * item.quantity}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Customer messaging */}
                      {(order.giftMessage || order.noteToSeller) && (
                        <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 space-y-2.5 text-xs">
                          {order.giftMessage && (
                            <div className="space-y-0.5">
                              <p className="font-bold text-indigo-800 flex items-center gap-1">
                                <Gift className="w-3.5 h-3.5" /> Gift message
                              </p>
                              <p className="text-gray-600 italic">"{order.giftMessage}"</p>
                            </div>
                          )}
                          {order.noteToSeller && (
                            <div className="space-y-0.5">
                              <p className="font-bold text-gray-700">Buyer Special Request Notes</p>
                              <p className="text-gray-600 italic">"{order.noteToSeller}"</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Shipping & Management action */}
                    <div className="space-y-4 lg:border-l lg:pl-6 border-gray-100 flex flex-col justify-between">
                      <div className="space-y-2.5">
                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" /> Shipping Address
                        </h4>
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

                      {/* Operations actions */}
                      <div className="pt-4 border-t border-gray-50 flex flex-col gap-2">
                        {order.status === "paid" && (
                          <Button
                            onClick={() => handleStatusChange(order.id, "processing")}
                            disabled={isPending}
                            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold"
                          >
                            {isPending ? (
                              <><Loader2 className="w-4 h-4 animate-spin" /> Updating...</>
                            ) : (
                              "Start Processing"
                            )}
                          </Button>
                        )}

                        {order.status === "processing" && shippingOrderId !== order.id && (
                          <Button
                            onClick={() => setShippingOrderId(order.id)}
                            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold"
                          >
                            Fulfill / Mark as Shipped
                          </Button>
                        )}

                        {/* Ship Details Panel */}
                        {shippingOrderId === order.id && (
                          <div className="space-y-3 bg-gray-50 border p-4 rounded-xl text-xs animate-in slide-in-from-top-1 duration-200">
                            <div className="space-y-1">
                              <Label htmlFor="tracking">Tracking URL</Label>
                              <Input
                                id="tracking"
                                required
                                placeholder="https://fedex.com/track/..."
                                value={trackingUrl}
                                onChange={(e) => setTrackingUrl(e.target.value)}
                                className="bg-white mt-1 h-8 text-xs"
                              />
                            </div>
                            <div className="space-y-1">
                              <Label htmlFor="delDate">Est. Delivery Date</Label>
                              <Input
                                id="delDate"
                                type="date"
                                placeholder="Select Date"
                                value={deliveryDate}
                                onChange={(e) => setDeliveryDate(e.target.value)}
                                className="bg-white mt-1 h-8 text-xs"
                              />
                            </div>
                            <div className="flex gap-1.5 justify-end pt-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setShippingOrderId(null)}
                                className="h-7 text-xs"
                              >
                                Cancel
                              </Button>
                              <Button
                                type="button"
                                disabled={isPending || !trackingUrl.trim()}
                                onClick={() => handleStatusChange(order.id, "shipped")}
                                size="sm"
                                className="bg-indigo-600 hover:bg-indigo-700 text-white h-7 text-xs rounded"
                              >
                                {isPending ? "Confirming..." : "Confirm Shipment"}
                              </Button>
                            </div>
                          </div>
                        )}

                        {order.status === "shipped" && order.trackingUrl && (
                          <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 space-y-1 text-xs">
                            <p className="text-[10px] text-gray-400 uppercase font-bold">Shipped with tracking</p>
                            <a
                              href={order.trackingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-indigo-600 hover:underline break-all block"
                            >
                              {order.trackingUrl}
                            </a>
                          </div>
                        )}

                        {order.status === "cancelled" && (
                          <div className="bg-red-50 p-3 rounded-lg border border-red-100 text-red-800 text-xs leading-relaxed">
                            <strong>Order Cancelled:</strong> {order.cancellationReason || "No reason provided."}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Custom Requests Tab Panel */}
      {activeTab === "broadcasts" && (
        <div className="space-y-4 animate-in fade-in duration-200">
          {customRequests.length === 0 ? (
            <div className="text-center py-20 border-2 border-dashed border-gray-100 rounded-2xl p-6 bg-white space-y-4">
              <div className="w-12 h-12 bg-gray-50 text-gray-300 rounded-full flex items-center justify-center mx-auto">
                <Sparkles className="w-6 h-6" />
              </div>
              <p className="text-sm text-gray-400">No active custom request broadcasts match your specializations.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {customRequests.map((req) => {
                const hasResponded = req.respondedSellerIds?.includes(sellerId);
                const isExpired = new Date(req.expiresAt) < new Date();
                const formattedDate = new Date(req.createdAt).toLocaleDateString();
                const deadlineDate = req.deadline
                  ? new Date(req.deadline).toLocaleDateString()
                  : "No deadline specified";

                return (
                  <div
                    key={req.id}
                    className="bg-white border border-gray-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow p-6 flex flex-col md:flex-row justify-between gap-6"
                  >
                    <div className="space-y-4 flex-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="px-2.5 py-0.5 rounded-full text-xxs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100 uppercase tracking-wider">
                          {req.category}
                        </span>
                        <span className="text-xxs text-gray-400 flex items-center gap-1 font-medium">
                          <Clock className="w-3.5 h-3.5" />
                          Created: {formattedDate}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h3 className="text-sm font-bold text-gray-900 leading-snug">{req.title}</h3>
                        <p className="text-xs text-gray-500 leading-relaxed">{req.description}</p>
                      </div>

                      {req.referenceImages && req.referenceImages.length > 0 && (
                        <div className="flex gap-2">
                          {req.referenceImages.map((img, idx) => (
                            <img
                              key={idx}
                              src={img}
                              alt="Reference"
                              className="w-10 h-10 object-cover rounded-lg border bg-gray-50"
                            />
                          ))}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 text-xxs border-t border-gray-100">
                        <div>
                          <p className="text-gray-400 font-bold uppercase tracking-wider">Est. Budget Range</p>
                          <p className="text-gray-700 font-semibold mt-0.5">
                            {req.budgetMin || req.budgetMax
                              ? `₹${req.budgetMin || 0} - ₹${req.budgetMax || "Any"}`
                              : "No budget specified"}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-400 font-bold uppercase tracking-wider">Deadline</p>
                          <p className="text-gray-700 font-semibold mt-0.5">{deadlineDate}</p>
                        </div>
                        <div>
                          <p className="text-gray-400 font-bold uppercase tracking-wider">Total Responses</p>
                          <p className="text-gray-700 font-semibold mt-0.5">{req.responseCount}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col justify-end items-end shrink-0 gap-2">
                      {hasResponded ? (
                        <div className="px-3 py-1.5 bg-green-50 text-green-700 rounded-xl text-xs font-bold border border-green-200 flex items-center gap-1.5">
                          <CheckCircle className="w-4 h-4" /> Responded
                        </div>
                      ) : (
                        <div className="space-y-1 w-full text-right">
                          <Button
                            onClick={() => handleRespondToRequest(req.id)}
                            disabled={respondingId === req.id || !isVerified || isExpired}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold py-2 px-4 shadow-sm w-full md:w-auto"
                          >
                            {respondingId === req.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              "Respond to Request"
                            )}
                          </Button>
                          {!isVerified && (
                            <p className="text-[10px] text-amber-600 font-semibold mt-1">Get verified to respond</p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
