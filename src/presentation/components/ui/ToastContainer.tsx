"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { 
  CheckCircle2, 
  AlertCircle, 
  Info, 
  X, 
  ShoppingCart, 
  Package, 
  Sparkles,
  ArrowRight
} from "lucide-react";

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "info";
  title: string;
  message: string;
  actionUrl?: string;
  actionText?: string;
}

export interface OrderSuccessData {
  orderId?: string;
  totalAmount?: number;
  itemsCount?: number;
}

export function ToastContainer() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [orderModalData, setOrderModalData] = useState<OrderSuccessData | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    const handleToastEvent = (e: Event) => {
      const detail = (e as CustomEvent<Omit<ToastMessage, "id">>).detail;
      if (!detail) return;

      const newToast: ToastMessage = {
        id: crypto.randomUUID(),
        type: detail.type || "success",
        title: detail.title || (detail.type === "error" ? "Action Failed" : "Success"),
        message: detail.message || "",
        actionUrl: detail.actionUrl,
        actionText: detail.actionText,
      };

      setToasts((prev) => [...prev.slice(-3), newToast]);

      // Auto-dismiss after 3.5 seconds
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== newToast.id));
      }, 3500);
    };

    const handleOrderPlacedEvent = (e: Event) => {
      const detail = (e as CustomEvent<OrderSuccessData>).detail;
      setOrderModalData(detail || {});
    };

    window.addEventListener("tinted:toast", handleToastEvent);
    window.addEventListener("tinted:order-placed", handleOrderPlacedEvent);

    return () => {
      window.removeEventListener("tinted:toast", handleToastEvent);
      window.removeEventListener("tinted:order-placed", handleOrderPlacedEvent);
    };
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  if (!mounted) return null;

  return createPortal(
    <>
      {/* Toast Notifications List (Top Right) */}
      <div className="fixed top-5 right-5 z-[10000] flex flex-col gap-3 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-start gap-3 p-4 rounded-2xl bg-stone-950/90 backdrop-blur-md text-white shadow-2xl border border-stone-800/80 animate-in slide-in-from-top-4 fade-in duration-300"
          >
            <div className="shrink-0 mt-0.5">
              {toast.type === "success" && (
                <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                  <CheckCircle2 className="w-4.5 h-4.5" />
                </div>
              )}
              {toast.type === "error" && (
                <div className="w-7 h-7 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center border border-red-500/30">
                  <AlertCircle className="w-4.5 h-4.5" />
                </div>
              )}
              {toast.type === "info" && (
                <div className="w-7 h-7 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
                  <Info className="w-4.5 h-4.5" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <h4 className="text-xs font-bold text-white tracking-wide">{toast.title}</h4>
              <p className="text-xs text-stone-300 mt-0.5 leading-relaxed">{toast.message}</p>
              
              {toast.actionUrl && (
                <Link
                  href={toast.actionUrl}
                  onClick={() => removeToast(toast.id)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-amber-400 hover:text-amber-300 mt-2 transition-colors"
                >
                  <span>{toast.actionText || "View Details"}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              )}
            </div>

            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="text-stone-400 hover:text-white p-1 rounded-lg transition-colors shrink-0"
              aria-label="Close notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Order Success Modal */}
      {orderModalData && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
          <div 
            className="fixed inset-0 bg-black/70 backdrop-blur-sm animate-in fade-in duration-300"
            onClick={() => setOrderModalData(null)}
          />

          <div className="relative z-10 w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl border border-stone-100 text-center space-y-6 animate-in zoom-in-95 duration-300">
            {/* Sparkle badge icon */}
            <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border-4 border-emerald-100/60 relative">
              <CheckCircle2 className="w-10 h-10 stroke-[2]" />
              <div className="absolute -top-1 -right-1 w-6 h-6 bg-amber-400 text-white rounded-full flex items-center justify-center shadow-sm">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full">
                Order Confirmed!
              </span>
              <h3 className="text-2xl font-bold font-display text-gray-900 tracking-tight">
                Thank You for Your Order!
              </h3>
              <p className="text-xs text-gray-500 max-w-xs mx-auto leading-relaxed">
                Your order has been placed successfully and sent to our master artisans for preparation.
              </p>
            </div>

            {orderModalData.totalAmount !== undefined && (
              <div className="bg-stone-50 border border-stone-200/80 p-4 rounded-2xl flex items-center justify-between text-xs font-semibold text-gray-700">
                <span>Total Paid</span>
                <span className="text-sm font-extrabold text-gray-900">₹{orderModalData.totalAmount}</span>
              </div>
            )}

            <div className="flex flex-col gap-2.5 pt-2">
              <Link href="/orders" onClick={() => setOrderModalData(null)}>
                <button
                  type="button"
                  className="w-full py-3.5 bg-gray-900 hover:bg-gray-800 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2"
                >
                  <Package className="w-4 h-4" />
                  View My Orders
                </button>
              </Link>
              <Link href="/" onClick={() => setOrderModalData(null)}>
                <button
                  type="button"
                  className="w-full py-3 bg-stone-100 hover:bg-stone-200 text-gray-700 rounded-xl text-xs font-semibold transition-colors"
                >
                  Continue Shopping
                </button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </>,
    document.body
  );
}
