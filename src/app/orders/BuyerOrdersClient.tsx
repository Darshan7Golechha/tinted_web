"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Package,
  Sparkles,
  Clock,
  MapPin,
  Gift,
  ChevronRight,
  ArrowRight,
  HelpCircle,
  AlertCircle,
  Plus,
  CheckCircle,
  Loader2,
  MessageSquare,
  Truck,
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { Order } from "@/domain/orders/entities/order";
import { CustomRequest } from "@/domain/orders/entities/custom-request";

interface Props {
  initialOrders: Order[];
  initialCustomRequests: CustomRequest[];
}

const STATUS_THEMES: Record<string, { bg: string; text: string; label: string }> = {
  accepted: { bg: "bg-amber-50 text-amber-700 border-amber-200", text: "text-amber-700", label: "Accepted (Unpaid)" },
  paid: { bg: "bg-blue-50 text-blue-700 border-blue-200", text: "text-blue-700", label: "Payment Confirmed" },
  processing: { bg: "bg-yellow-50 text-yellow-700 border-yellow-200", text: "text-yellow-700", label: "Processing" },
  shipped: { bg: "bg-purple-50 text-purple-700 border-purple-200", text: "text-purple-700", label: "Shipped" },
  delivered: { bg: "bg-green-50 text-green-700 border-green-200", text: "text-green-700", label: "Delivered" },
  completed: { bg: "bg-emerald-50 text-emerald-700 border-emerald-200", text: "text-emerald-700", label: "Completed" },
  cancelled: { bg: "bg-red-50 text-red-700 border-red-200", text: "text-red-700", label: "Cancelled" },
  return_requested: { bg: "bg-orange-50 text-orange-700 border-orange-200", text: "text-orange-700", label: "Return Requested" },
  refunded: { bg: "bg-gray-50 text-gray-700 border-gray-200", text: "text-gray-700", label: "Refunded" },
};

export default function BuyerOrdersClient({ initialOrders, initialCustomRequests }: Props) {
  const [activeTab, setActiveTab] = useState<"direct" | "custom">("direct");
  const [customRequests, setCustomRequests] = useState<CustomRequest[]>(initialCustomRequests);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const handleCloseRequest = async (requestId: string) => {
    setUpdatingId(requestId);
    try {
      const res = await fetch(`/api/custom-requests/${requestId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "fulfilled" }),
      });
      if (res.ok) {
        setCustomRequests((prev) =>
          prev.map((r) => (r.id === requestId ? { ...r, metadata: { ...r.metadata, isFulfilled: true } } : r))
        );
      }
    } catch (err) {
      console.error("Failed to close request:", err);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold font-display text-gray-900 tracking-tight">Order History</h1>
          <p className="text-sm text-gray-500 mt-1">Track direct purchases and custom order request broadcasts.</p>
        </div>
        {activeTab === "custom" && (
          <Button asChild className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-sm flex items-center gap-2">
            <Link href="/custom-requests/new">
              <Plus className="w-4 h-4" /> Request Custom Creation
            </Link>
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab("direct")}
          className={`py-3 px-6 text-sm font-semibold border-b-2 transition-all ${
            activeTab === "direct"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          Direct Orders ({initialOrders.length})
        </button>
        <button
          onClick={() => setActiveTab("custom")}
          className={`py-3 px-6 text-sm font-semibold border-b-2 transition-all ${
            activeTab === "custom"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          Custom Request Broadcasts ({customRequests.length})
        </button>
      </div>

      {/* Direct Orders Panel */}
      {activeTab === "direct" && (
        <div className="space-y-4">
          {initialOrders.length === 0 ? (
            <div className="text-center py-20 bg-white border rounded-2xl p-6 shadow-sm space-y-6">
              <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto">
                <Package className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-gray-900">No Orders Placed Yet</h2>
                <p className="text-sm text-gray-500 max-w-sm mx-auto">
                  Once you buy handcrafted items, your orders will appear here.
                </p>
              </div>
              <Button asChild className="bg-indigo-600 hover:bg-indigo-700">
                <Link href="/search" className="flex items-center gap-2">
                  Start Shopping <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </div>
          ) : (
            initialOrders.map((order) => {
              const theme = STATUS_THEMES[order.status] || {
                bg: "bg-gray-50 text-gray-700 border-gray-200",
                text: "text-gray-700",
                label: order.status,
              };

              return (
                <div
                  key={order.id}
                  className="bg-white border border-gray-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col md:flex-row justify-between p-6 gap-6"
                >
                  <div className="space-y-4 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${theme.bg}`}>
                        {theme.label}
                      </span>
                      <span className="text-xs text-gray-400">
                        ID: <span className="font-mono text-gray-600">{order.id.slice(0, 8)}...</span>
                      </span>
                      <span className="text-xs text-gray-400 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(order.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {order.items?.map((item) => (
                        <div key={item.id} className="text-sm text-gray-700 flex items-center gap-2">
                          <span className="font-semibold">{item.quantity}x</span>
                          {item.productThumbnailUrl && (
                            <img
                              src={item.productThumbnailUrl}
                              alt={item.productTitle || "Thumbnail"}
                              className="w-8 h-8 object-cover rounded border"
                            />
                          )}
                          <span className="font-medium text-gray-900">
                            {item.productTitle || `Product ID: ${item.productId.slice(0, 8)}...`}
                          </span>
                          <span className="text-xs text-gray-400 font-bold">·</span>
                          <span className="font-semibold text-gray-950">₹{item.unitPrice * item.quantity}</span>
                        </div>
                      ))}
                    </div>

                    {(order.trackingId || order.trackingUrl) && (
                      <div className="bg-purple-50/70 border border-purple-100/90 p-3 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 bg-purple-600 text-white rounded-lg flex items-center justify-center shrink-0 shadow-2xs">
                            <Truck className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-purple-900">Shipment Live Tracking</p>
                            <p className="font-mono font-bold text-purple-950 text-xs truncate">
                              {order.trackingId ? `Tracking ID: ${order.trackingId}` : "Order Dispatched"}
                            </p>
                          </div>
                        </div>
                        {order.trackingUrl ? (
                          <a
                            href={order.trackingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold text-xs transition-colors flex items-center gap-1 shrink-0 shadow-2xs"
                          >
                            Track Package ↗
                          </a>
                        ) : (
                          order.estimatedDeliveryDate && (
                            <span suppressHydrationWarning className="text-xxs font-bold text-purple-700 bg-purple-100 px-2.5 py-1 rounded-full shrink-0">
                              Est: {new Date(order.estimatedDeliveryDate).toLocaleDateString()}
                            </span>
                          )
                        )}
                      </div>
                    )}

                    <div className="flex gap-4 text-xs text-gray-500 pt-2">
                      {order.giftWrapCost > 0 && (
                        <span className="flex items-center gap-1">
                          <Gift className="w-3.5 h-3.5 text-indigo-500" /> Gift wrapped
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-gray-400" /> Shipping Address: {order.shippingAddress ? `${order.shippingAddress.line1}, ${order.shippingAddress.city}` : `Address ID: ${order.addressId ? order.addressId.slice(0, 8) : "N/A"}...`}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between items-end shrink-0 gap-4">
                    <div className="text-right">
                      <p className="text-xs text-gray-400">Total Price</p>
                      <p className="text-2xl font-bold text-gray-900">₹{order.totalPrice}</p>
                    </div>
                    <Button asChild variant="outline" className="rounded-xl border-gray-300 hover:bg-gray-50">
                      <Link href={`/orders/${order.id}`} className="flex items-center gap-2">
                        View Details <ChevronRight className="w-4 h-4" />
                      </Link>
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Custom Requests Panel */}
      {activeTab === "custom" && (
        <div className="space-y-4">
          {customRequests.length === 0 ? (
            <div className="text-center py-20 bg-white border rounded-2xl p-6 shadow-sm space-y-6">
              <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto shadow-inner animate-pulse">
                <Sparkles className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-gray-900">No Custom Requests Yet</h2>
                <p className="text-sm text-gray-500 max-w-sm mx-auto">
                  Looking for something completely bespoke? Broadcast a request and get matched with verified artisans.
                </p>
              </div>
              <Button asChild className="bg-indigo-600 hover:bg-indigo-700">
                <Link href="/custom-requests/new" className="flex items-center gap-2">
                  Request Custom Creation <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </div>
          ) : (
            customRequests.map((req) => {
              const isExpired = new Date(req.expiresAt) < new Date();
              const isFulfilled = req.metadata?.isFulfilled || req.metadata?.status === "fulfilled";
              const formattedDate = new Date(req.createdAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              });
              const deadlineDate = req.deadline
                ? new Date(req.deadline).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })
                : "No deadline specified";

              return (
                <div
                  key={req.id}
                  className="bg-white border border-gray-200 rounded-2xl shadow-sm hover:shadow-md transition-all p-6 flex flex-col md:flex-row justify-between gap-6"
                >
                  <div className="space-y-4 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                          isFulfilled
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : isExpired
                            ? "bg-red-50 text-red-700 border-red-200"
                            : "bg-indigo-50 text-indigo-700 border-indigo-200"
                        }`}
                      >
                        {isFulfilled ? "Fulfilled / Closed" : isExpired ? "Expired" : "Active"}
                      </span>
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-gray-50 text-gray-600 border border-gray-200">
                        {req.category}
                      </span>
                      <span className="text-xs text-gray-400 flex items-center gap-1 font-medium">
                        <Clock className="w-3.5 h-3.5" />
                        Created: {formattedDate}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-lg font-bold text-gray-900 leading-snug">{req.title}</h3>
                      <p className="text-xs text-gray-600 max-w-2xl leading-relaxed">{req.description}</p>
                    </div>

                    {req.referenceImages && req.referenceImages.length > 0 && (
                      <div className="flex gap-2 pt-1">
                        {req.referenceImages.map((img, idx) => (
                          <img
                            key={idx}
                            src={img}
                            alt="Reference"
                            className="w-12 h-12 object-cover rounded-lg border bg-gray-50"
                          />
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 pt-2 text-xs border-t border-gray-100">
                      <div>
                        <p className="text-gray-400 font-bold uppercase tracking-wider text-[10px]">Estimated Budget</p>
                        <p className="text-gray-900 font-semibold mt-0.5">
                          {req.budgetMin || req.budgetMax
                            ? `₹${req.budgetMin || 0} - ₹${req.budgetMax || "Any"}`
                            : "No budget specified"}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-400 font-bold uppercase tracking-wider text-[10px]">Required By</p>
                        <p className="text-gray-900 font-semibold mt-0.5">{deadlineDate}</p>
                      </div>
                      <div>
                        <p className="text-gray-400 font-bold uppercase tracking-wider text-[10px]">Artisan Responses</p>
                        <p className="text-indigo-600 font-semibold mt-0.5 flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5" />
                          {req.responseCount === 1 ? "1 Response" : `${req.responseCount} Responses`}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Buyer Action Controls */}
                  <div className="flex flex-col justify-between items-end shrink-0 gap-3">
                    <Button asChild variant="outline" className="rounded-xl border-indigo-200 text-indigo-700 bg-indigo-50/50 hover:bg-indigo-100 text-xs font-semibold">
                      <Link href="/chats" className="flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5" /> View Inbox Chats
                      </Link>
                    </Button>

                    {!isFulfilled && !isExpired && (
                      <Button
                        onClick={() => handleCloseRequest(req.id)}
                        disabled={updatingId === req.id}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold px-4 py-2 flex items-center gap-1.5 shadow-sm"
                      >
                        {updatingId === req.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <>
                            <CheckCircle className="w-3.5 h-3.5" /> Mark as Fulfilled
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
