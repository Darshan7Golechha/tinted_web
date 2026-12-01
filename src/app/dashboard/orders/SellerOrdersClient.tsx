"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Package,
  MapPin,
  Clock,
  Gift,
  AlertTriangle,
  Loader2,
  CheckCircle,
  Sparkles,
  MessageSquare,
  User,
  Phone,
  Mail,
  Printer,
  Truck,
  Hash,
  Calendar,
  Copy,
  Check,
  ExternalLink,
  Link as LinkIcon,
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

const getCompactStatusBadge = (status: OrderStatus) => {
  switch (status) {
    case "paid":
      return (
        <span className="text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/80 flex items-center gap-1">
          <Package className="w-3 h-3 text-blue-600" /> New Order
        </span>
      );
    case "processing":
      return (
        <span className="text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200/80 flex items-center gap-1">
          <Clock className="w-3 h-3 text-amber-600" /> Processing
        </span>
      );
    case "shipped":
      return (
        <span className="text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200/80 flex items-center gap-1">
          <Truck className="w-3 h-3 text-purple-600" /> Shipped
        </span>
      );
    case "delivered":
      return (
        <span className="text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 flex items-center gap-1">
          <CheckCircle className="w-3 h-3 text-emerald-600" /> Delivered
        </span>
      );
    case "cancelled":
      return (
        <span className="text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200/80 flex items-center gap-1">
          <AlertTriangle className="w-3 h-3 text-red-600" /> Cancelled
        </span>
      );
    default:
      return (
        <span className="text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full bg-gray-50 text-gray-700 border border-gray-200">
          {status}
        </span>
      );
  }
};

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
  const [trackingId, setTrackingId] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [respondingId, setRespondingId] = useState<string | null>(null);

  useEffect(() => {
    setOrders(initialOrders);
    setCustomRequests(initialCustomRequests);
  }, [initialOrders, initialCustomRequests]);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(label);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleStatusChange = (orderId: string, nextStatus: OrderStatus) => {
    setError(null);
    startTransition(async () => {
      try {
        const body: any = { status: nextStatus };
        if (nextStatus === "shipped") {
          if (!trackingId.trim() && !trackingUrl.trim()) {
            setError("Please enter a Tracking ID or Tracking URL to confirm shipment.");
            return;
          }
          if (trackingId.trim()) body.tracking_id = trackingId.trim();
          if (trackingUrl.trim()) body.tracking_url = trackingUrl.trim();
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
                  trackingId: body.tracking_id !== undefined ? body.tracking_id : o.trackingId,
                  trackingUrl: body.tracking_url !== undefined ? body.tracking_url : o.trackingUrl,
                  estimatedDeliveryDate: body.estimated_delivery_date !== undefined
                    ? new Date(body.estimated_delivery_date)
                    : o.estimatedDeliveryDate,
                }
              : o
          )
        );

        setShippingOrderId(null);
        setTrackingId("");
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
                responseCount: json.alreadyResponded ? req.responseCount : req.responseCount + 1,
                respondedSellerIds: req.respondedSellerIds?.includes(sellerId)
                  ? req.respondedSellerIds
                  : [...(req.respondedSellerIds || []), sellerId],
              }
            : req
        )
      );

      if (json.chatId) {
        router.push(`/chats?chatId=${json.chatId}`);
      }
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
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-start gap-2 animate-in fade-in">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-gray-200 overflow-x-auto whitespace-nowrap scrollbar-none">
        <button
          onClick={() => setActiveTab("orders")}
          className={`py-3 px-4 sm:px-6 text-xs font-bold uppercase tracking-wider border-b-2 shrink-0 transition-all ${
            activeTab === "orders"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-gray-400 hover:text-gray-600"
          }`}
        >
          Direct Orders ({orders.length})
        </button>
        <button
          onClick={() => setActiveTab("broadcasts")}
          className={`py-3 px-4 sm:px-6 text-xs font-bold uppercase tracking-wider border-b-2 shrink-0 transition-all ${
            activeTab === "broadcasts"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-gray-400 hover:text-gray-600"
          }`}
        >
          Custom Request Broadcasts ({customRequests.length})
        </button>
      </div>

      {/* Direct Orders Tab Panel */}
      {activeTab === "orders" && (
        <div className="space-y-6">
          {/* Filter Dropdown */}
          <div className="flex flex-wrap items-center gap-2 border-b pb-4 border-gray-100">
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
                  className="bg-white border border-gray-200/80 rounded-2xl shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col"
                >
                  {/* Header Bar */}
                  <div className="bg-slate-50/80 px-5 sm:px-6 py-3.5 border-b border-gray-100 flex flex-wrap justify-between items-center gap-3">
                    <div className="flex flex-wrap items-center gap-3 min-w-0">
                      {getCompactStatusBadge(order.status)}

                      {/* Order ID Tag with Copy */}
                      <div className="flex items-center gap-1.5 bg-white border border-gray-200/80 rounded-lg px-2.5 py-1 shadow-2xs">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Order ID:</span>
                        <span className="text-xs font-mono font-bold text-gray-700 truncate max-w-[160px] sm:max-w-none">
                          {order.id}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(order.id, `order-${order.id}`)}
                          className="text-gray-400 hover:text-indigo-600 transition-colors p-0.5 shrink-0"
                          title="Copy Order ID"
                        >
                          {copiedId === `order-${order.id}` ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                      {/* Gift Wrapping Badge */}
                      {order.giftWrapCost > 0 && (
                        <span className="text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200/80 flex items-center gap-1">
                          <Gift className="w-3 h-3 text-purple-600" /> Gift Wrapping (+₹{order.giftWrapCost})
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 shrink-0 text-xs">
                      <span suppressHydrationWarning className="text-gray-500 font-medium flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-gray-400" />
                        {new Date(order.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                      <span className="text-gray-300 font-bold">|</span>
                      <span className="font-bold text-indigo-900 bg-indigo-50/80 border border-indigo-100 px-3 py-1 rounded-full">
                        Total: ₹{order.totalPrice}
                      </span>
                    </div>
                  </div>

                  {/* Body Content - Balanced 2-Column Section */}
                  <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                    {/* Left Column: Items & Customer Notes */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b pb-2 border-gray-100">
                        <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                          <Package className="w-3.5 h-3.5 text-gray-400" /> Items Ordered ({order.items?.length || 0})
                        </h4>
                        <span className="text-xs font-semibold text-gray-900">Subtotal: ₹{order.totalPrice - order.shippingCost - order.giftWrapCost}</span>
                      </div>

                      <div className="space-y-2.5">
                        {order.items?.map((item) => (
                          <div
                            key={item.id}
                            className="p-3 bg-gray-50/60 rounded-xl border border-gray-100/80 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {item.productThumbnailUrl ? (
                                <img
                                  src={item.productThumbnailUrl}
                                  alt={item.productTitle || "Thumbnail"}
                                  className="w-12 h-12 object-cover rounded-lg border bg-white shrink-0"
                                />
                              ) : (
                                <div className="w-12 h-12 bg-white border rounded-lg flex items-center justify-center text-gray-400 shrink-0">
                                  <Package className="w-5 h-5 text-gray-300" />
                                </div>
                              )}
                              <div className="min-w-0 space-y-0.5">
                                <p className="text-xs font-bold text-gray-900 truncate leading-snug">
                                  {item.productTitle || `Product ${item.productId}`}
                                </p>
                                <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-500 font-medium">
                                  <span>Qty: <strong>{item.quantity}</strong></span>
                                  <span>·</span>
                                  <span>Unit: ₹{item.unitPrice}</span>
                                  {item.variantName && (
                                    <span className="bg-gray-200/70 text-gray-700 text-xxs font-semibold px-1.5 py-0.5 rounded">
                                      {item.variantName}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <span className="font-bold text-xs text-gray-900 shrink-0">
                              ₹{item.unitPrice * item.quantity}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Gift / Special Request Notes */}
                      {(order.giftWrapCost > 0 || order.giftMessage || order.noteToSeller) && (
                        <div className="bg-gradient-to-r from-purple-50/70 to-indigo-50/70 border border-purple-100/80 rounded-xl p-3.5 space-y-2 text-xs">
                          {order.giftWrapCost > 0 && (
                            <div className="flex items-center gap-1.5 font-bold text-purple-900 text-[10px] uppercase tracking-wider">
                              <Gift className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                              <span>Gift Wrapping Requested (+₹{order.giftWrapCost})</span>
                            </div>
                          )}
                          {order.giftMessage && (
                            <div>
                              <p className="font-bold text-purple-900 flex items-center gap-1.5 text-[10px] uppercase tracking-wider">
                                <Gift className="w-3.5 h-3.5 text-purple-600" /> Gift Message
                              </p>
                              <p className="text-gray-700 italic mt-0.5 leading-relaxed">"{order.giftMessage}"</p>
                            </div>
                          )}
                          {order.noteToSeller && (
                            <div>
                              <p className="font-bold text-indigo-900 text-[10px] uppercase tracking-wider">Buyer Notes</p>
                              <p className="text-gray-700 italic mt-0.5 leading-relaxed">"{order.noteToSeller}"</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Right Column: Customer & Shipping Details */}
                    <div className="space-y-4">
                      {/* Customer Details Box */}
                      <div className="bg-indigo-50/40 p-4 rounded-xl border border-indigo-100/60 space-y-2">
                        <h4 className="text-[11px] font-bold text-indigo-900 uppercase tracking-wider flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-indigo-600" /> Customer Information
                        </h4>
                        <div className="text-xs space-y-1">
                          <p className="font-bold text-gray-900 text-sm">
                            {order.buyerProfile?.fullName || "Valued Customer"}
                          </p>
                          {order.buyerProfile?.email && (
                            <a
                              href={`mailto:${order.buyerProfile.email}`}
                              className="flex items-center gap-1.5 text-gray-600 hover:text-indigo-600 font-medium truncate"
                            >
                              <Mail className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                              <span className="truncate">{order.buyerProfile.email}</span>
                            </a>
                          )}
                          {order.buyerProfile?.phone && (
                            <a
                              href={`tel:${order.buyerProfile.phone}`}
                              className="flex items-center gap-1.5 text-gray-600 hover:text-indigo-600 font-medium"
                            >
                              <Phone className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                              <span>{order.buyerProfile.phone}</span>
                            </a>
                          )}
                        </div>
                      </div>

                      {/* Shipping Address Box */}
                      <div className="bg-gray-50/70 p-4 rounded-xl border border-gray-100 space-y-2 text-xs">
                        <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-gray-400" /> Shipping Destination
                        </h4>
                        {order.shippingAddress ? (
                          <div className="text-gray-600 leading-relaxed font-medium">
                            <p className="font-bold text-gray-900 capitalize">{order.shippingAddress.label}</p>
                            <p>{order.shippingAddress.line1}</p>
                            {order.shippingAddress.line2 && <p>{order.shippingAddress.line2}</p>}
                            <p>{order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode}</p>
                          </div>
                        ) : (
                          <p className="text-gray-500 font-mono text-xs">Ref ID: {order.addressId || "N/A"}</p>
                        )}
                      </div>

                      {/* Active Tracking Info Box */}
                      {(order.trackingId || order.trackingUrl) && (
                        <div className="bg-purple-50/60 p-4 rounded-xl border border-purple-100 space-y-2.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-900 flex items-center gap-1.5">
                              <Truck className="w-3.5 h-3.5 text-purple-600" /> Tracking Details
                            </span>
                            {order.estimatedDeliveryDate && (
                              <span suppressHydrationWarning className="text-[10px] font-semibold text-purple-700 bg-purple-100/80 px-2 py-0.5 rounded-full">
                                Est. Delivery: {new Date(order.estimatedDeliveryDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                              </span>
                            )}
                          </div>

                          {order.trackingId && (
                            <div className="flex items-center justify-between bg-white p-2.5 rounded-lg border border-purple-100">
                              <div className="space-y-0.5 min-w-0">
                                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Tracking ID / AWB</p>
                                <p className="font-mono font-bold text-purple-900 text-xs truncate">{order.trackingId}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopy(order.trackingId!, `track-${order.id}`)}
                                className="flex items-center gap-1 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-md transition-colors shrink-0 ml-2"
                              >
                                {copiedId === `track-${order.id}` ? (
                                  <Check className="w-3 h-3 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                                {copiedId === `track-${order.id}` ? "Copied" : "Copy"}
                              </button>
                            </div>
                          )}

                          {order.trackingUrl && (
                            <a
                              href={order.trackingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-white hover:bg-indigo-50/50 p-2.5 rounded-lg border border-indigo-100 transition-colors w-full justify-between"
                            >
                              <span className="truncate">Open Courier Portal</span>
                              <ExternalLink className="w-3.5 h-3.5 shrink-0 text-indigo-500" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Inline Fulfillment Drawer */}
                    {shippingOrderId === order.id && (
                      <div className="col-span-1 md:col-span-2 bg-gradient-to-br from-indigo-50/90 to-purple-50/90 border border-indigo-200/80 p-5 rounded-xl space-y-4 animate-in slide-in-from-top-2 duration-200">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-indigo-100 pb-3 gap-1">
                          <h4 className="text-xs font-bold text-indigo-950 uppercase tracking-wider flex items-center gap-2">
                            <Truck className="w-4 h-4 text-indigo-600" /> Order Fulfillment Details
                          </h4>
                          <span className="text-[11px] text-indigo-600 font-semibold">
                            ✓ Buyer will automatically receive an in-app & email notification
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div className="space-y-1.5">
                            <Label htmlFor={`trackId-${order.id}`} className="text-xs font-bold text-gray-700 flex items-center gap-1">
                              <Hash className="w-3.5 h-3.5 text-indigo-600" /> Tracking ID / AWB Number <span className="text-red-500">*</span>
                            </Label>
                            <Input
                              id={`trackId-${order.id}`}
                              placeholder="e.g. AWB-9840281"
                              value={trackingId}
                              onChange={(e) => setTrackingId(e.target.value)}
                              className="bg-white border-indigo-200 focus:border-indigo-600 h-9 text-xs font-mono"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <Label htmlFor={`trackUrl-${order.id}`} className="text-xs font-bold text-gray-700 flex items-center gap-1">
                              <LinkIcon className="w-3.5 h-3.5 text-indigo-600" /> Tracking URL
                            </Label>
                            <Input
                              id={`trackUrl-${order.id}`}
                              placeholder="https://fedex.com/track/..."
                              value={trackingUrl}
                              onChange={(e) => setTrackingUrl(e.target.value)}
                              className="bg-white border-indigo-200 focus:border-indigo-600 h-9 text-xs"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <Label htmlFor={`delDate-${order.id}`} className="text-xs font-bold text-gray-700 flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-indigo-600" /> Est. Delivery Date
                            </Label>
                            <Input
                              id={`delDate-${order.id}`}
                              type="date"
                              value={deliveryDate}
                              onChange={(e) => setDeliveryDate(e.target.value)}
                              className="bg-white border-indigo-200 focus:border-indigo-600 h-9 text-xs"
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-indigo-100">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setShippingOrderId(null);
                              setTrackingId("");
                              setTrackingUrl("");
                              setDeliveryDate("");
                            }}
                            className="text-xs text-gray-600 hover:bg-white/60 h-8"
                          >
                            Cancel
                          </Button>
                          <Button
                            type="button"
                            disabled={isPending || (!trackingId.trim() && !trackingUrl.trim())}
                            onClick={() => handleStatusChange(order.id, "shipped")}
                            size="sm"
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs h-8 rounded-lg shadow-sm"
                          >
                            {isPending ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" /> Confirming...
                              </>
                            ) : (
                              "Confirm Shipment"
                            )}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Footer Operations Bar */}
                  <div className="bg-slate-50/70 px-5 sm:px-6 py-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                    <Link href={`/dashboard/orders/${order.id}/invoice`} target="_blank">
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-lg text-xs font-semibold border-gray-200 text-gray-700 hover:bg-white flex items-center gap-1.5 h-8"
                      >
                        <Printer className="w-3.5 h-3.5 text-gray-500" /> Print Tax Invoice
                      </Button>
                    </Link>

                    <div className="flex items-center gap-2">
                      {order.status === "paid" && (
                        <Button
                          onClick={() => handleStatusChange(order.id, "processing")}
                          disabled={isPending}
                          size="sm"
                          className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold h-8"
                        >
                          {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Start Processing"}
                        </Button>
                      )}

                      {order.status === "processing" && shippingOrderId !== order.id && (
                        <Button
                          onClick={() => setShippingOrderId(order.id)}
                          size="sm"
                          className="bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold h-8 flex items-center gap-1.5 shadow-2xs"
                        >
                          <Truck className="w-3.5 h-3.5" /> Fulfill / Mark as Shipped
                        </Button>
                      )}

                      {order.status === "shipped" && (
                        <span className="text-xs font-bold text-purple-700 bg-purple-50 px-3 py-1 rounded-lg border border-purple-200/80 flex items-center gap-1.5">
                          <Truck className="w-3.5 h-3.5 text-purple-600" /> Shipped to Buyer
                        </span>
                      )}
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
                    className="bg-white border border-gray-200 rounded-2xl shadow-xs hover:shadow-md transition-shadow p-6 flex flex-col md:flex-row justify-between gap-6"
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
                        <div className="space-y-1 w-full text-right">
                          <Button
                            onClick={() => handleRespondToRequest(req.id)}
                            disabled={respondingId === req.id}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold py-2 px-4 shadow-xs w-full md:w-auto flex items-center justify-center gap-1.5"
                          >
                            {respondingId === req.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <>
                                <MessageSquare className="w-3.5 h-3.5" /> Open Chat Thread
                              </>
                            )}
                          </Button>
                          <span className="text-[10px] text-emerald-600 font-bold block text-right">
                            ✓ Responded (Chat Active)
                          </span>
                        </div>
                      ) : (
                        <div className="space-y-1 w-full text-right">
                          <Button
                            onClick={() => handleRespondToRequest(req.id)}
                            disabled={respondingId === req.id || !isVerified || isExpired}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold py-2 px-4 shadow-xs w-full md:w-auto"
                          >
                            {respondingId === req.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              "Respond & Open Chat"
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
