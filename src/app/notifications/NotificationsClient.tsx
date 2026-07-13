"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Package,
  CreditCard,
  CheckCircle,
  XCircle,
  Truck,
  Star,
  MessageSquare,
  MessageCircle,
  ShieldCheck,
  ShieldAlert,
  DollarSign,
  AlertTriangle,
  Gift,
  Check,
  Trash2,
  Inbox,
  RefreshCw,
  Eye,
  EyeOff,
} from "lucide-react";
import { createClient } from "@/infrastructure/supabase/client";
import { Notification } from "@/domain/notifications/entities/Notification";
import { NotificationType } from "@/domain/notifications/value-objects/NotificationType";
import { motion, AnimatePresence } from "framer-motion";

interface NotificationsClientProps {
  currentUserId: string;
}

export default function NotificationsClient({ currentUserId }: NotificationsClientProps) {
  const supabase = createClient();
  const router = useRouter();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = async (cursor?: string | null, replace = false) => {
    try {
      if (replace || !cursor) setLoading(true);

      const url = new URL("/api/notifications", window.location.origin);
      url.searchParams.set("limit", "15");

      if (cursor) {
        url.searchParams.set("cursor", cursor);
      }

      if (filter === "unread") {
        url.searchParams.set("is_read", "false");
      } else if (filter === "read") {
        url.searchParams.set("is_read", "true");
      }

      const res = await fetch(url.toString());
      if (res.ok) {
        const json = await res.json();
        const fetchedData: Notification[] = json.data || [];

        if (cursor && !replace) {
          setNotifications((prev) => {
            const combined = [...prev, ...fetchedData];
            // Deduplicate by ID
            return combined.filter(
              (item, idx, self) => self.findIndex((n) => n.id === item.id) === idx
            );
          });
        } else {
          setNotifications(fetchedData);
        }

        setHasMore(json.meta?.has_more || false);
        setNextCursor(json.meta?.next_cursor || null);
        setUnreadCount(json.meta?.unread_count || 0);
      }
    } catch (err) {
      console.error("Error fetching notifications:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications(null, true);
  }, [filter]);

  // Real-time subscription
  useEffect(() => {
    const channel = supabase
      .channel(`notifications-page-${currentUserId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${currentUserId}`,
        },
        () => {
          fetchNotifications(null, true);
          window.dispatchEvent(
            new CustomEvent("tinted:badge-update", { detail: { type: "notifications" } })
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUserId, filter]);

  const handleMarkAllAsRead = async () => {
    try {
      const res = await fetch("/api/notifications/read-all", { method: "PATCH" });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        setUnreadCount(0);
        window.dispatchEvent(
          new CustomEvent("tinted:badge-update", { detail: { type: "notifications" } })
        );
      }
    } catch (err) {
      console.error("Error marking all read:", err);
    }
  };

  const handleClearAll = async () => {
    if (!confirm("Are you sure you want to clear all notification history? This cannot be undone.")) {
      return;
    }
    try {
      const res = await fetch("/api/notifications", { method: "DELETE" });
      if (res.ok) {
        setNotifications([]);
        setUnreadCount(0);
        setHasMore(false);
        setNextCursor(null);
        window.dispatchEvent(
          new CustomEvent("tinted:badge-update", { detail: { type: "notifications" } })
        );
      }
    } catch (err) {
      console.error("Error clearing all notifications:", err);
    }
  };

  const handleMarkAsRead = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      const res = await fetch(`/api/notifications/${id}/read`, { method: "PATCH" });
      if (res.ok) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
        window.dispatchEvent(
          new CustomEvent("tinted:badge-update", { detail: { type: "notifications" } })
        );
      }
    } catch (err) {
      console.error("Error marking read:", err);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      const res = await fetch(`/api/notifications/${id}`, { method: "DELETE" });
      if (res.ok) {
        setNotifications((prev) => prev.filter((n) => n.id !== id));
        const wasUnread = notifications.find((n) => n.id === id)?.isRead === false;
        if (wasUnread) {
          setUnreadCount((c) => Math.max(0, c - 1));
        }
        window.dispatchEvent(
          new CustomEvent("tinted:badge-update", { detail: { type: "notifications" } })
        );
      }
    } catch (err) {
      console.error("Error deleting notification:", err);
    }
  };

  const handleNotificationClick = async (notif: Notification) => {
    if (!notif.isRead) {
      try {
        await fetch(`/api/notifications/${notif.id}/read`, { method: "PATCH" });
        window.dispatchEvent(
          new CustomEvent("tinted:badge-update", { detail: { type: "notifications" } })
        );
      } catch (err) {
        console.error("Error marking read on click:", err);
      }
    }
    if (notif.link) {
      router.push(notif.link);
    }
  };

  const getIcon = (type: NotificationType) => {
    switch (type) {
      case "order_placed":
        return <Package className="h-5 w-5 text-indigo-500" />;
      case "order_paid":
        return <CreditCard className="h-5 w-5 text-emerald-500" />;
      case "order_accepted":
        return <CheckCircle className="h-5 w-5 text-emerald-500" />;
      case "order_declined":
        return <XCircle className="h-5 w-5 text-red-500" />;
      case "order_shipped":
        return <Truck className="h-5 w-5 text-amber-500" />;
      case "order_delivered":
        return <Gift className="h-5 w-5 text-emerald-600" />;
      case "review_received":
        return <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />;
      case "review_reply_received":
        return <MessageSquare className="h-5 w-5 text-indigo-500" />;
      case "message_received":
        return <MessageCircle className="h-5 w-5 text-sky-500" />;
      case "kyc_approved":
        return <ShieldCheck className="h-5 w-5 text-emerald-500" />;
      case "kyc_rejected":
        return <ShieldAlert className="h-5 w-5 text-red-500" />;
      case "payout_processed":
        return <DollarSign className="h-5 w-5 text-emerald-500" />;
      case "payout_failed":
        return <AlertTriangle className="h-5 w-5 text-red-500" />;
      default:
        return <Bell className="h-5 w-5 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-display">Notifications</h1>
          <p className="text-sm text-slate-500 mt-1">
            You have {unreadCount} unread notification{unreadCount !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-all duration-200"
            >
              <Check className="h-4 w-4" />
              Mark all read
            </button>
          )}
          {notifications.length > 0 && (
            <button
              onClick={handleClearAll}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition-all duration-200"
            >
              <Trash2 className="h-4 w-4" />
              Clear history
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex border-b border-slate-200 gap-6">
        <button
          onClick={() => setFilter("all")}
          className={`pb-3 text-sm font-semibold border-b-2 transition-all ${
            filter === "all"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          All
        </button>
        <button
          onClick={() => setFilter("unread")}
          className={`pb-3 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 ${
            filter === "unread"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          Unread
          {unreadCount > 0 && (
            <span className="bg-indigo-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
              {unreadCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setFilter("read")}
          className={`pb-3 text-sm font-semibold border-b-2 transition-all ${
            filter === "read"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          Read
        </button>
      </div>

      {/* Notifications List */}
      <div className="space-y-4">
        {loading && notifications.length === 0 ? (
          <div className="flex items-center justify-center py-16 bg-white rounded-2xl border border-slate-100 shadow-sm">
            <RefreshCw className="h-6 w-6 text-indigo-600 animate-spin" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-slate-100 shadow-sm text-slate-400">
            <Inbox className="h-12 w-12 mb-4 stroke-[1.2]" />
            <p className="text-sm font-medium">No notifications found</p>
            <p className="text-xs mt-1">We will notify you here when important things happen!</p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {notifications.map((notif) => (
                <motion.div
                  key={notif.id}
                  layout
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -50 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => handleNotificationClick(notif)}
                  className={`p-4 rounded-2xl border transition-all duration-200 cursor-pointer flex gap-4 bg-white hover:shadow-md ${
                    !notif.isRead ? "border-indigo-100 bg-indigo-50/5" : "border-slate-100"
                  }`}
                >
                  {/* Icon */}
                  <div className="flex-shrink-0">
                    <div className="h-10 w-10 rounded-full bg-slate-50 flex items-center justify-center border border-slate-100">
                      {getIcon(notif.type)}
                    </div>
                  </div>

                  {/* Body */}
                  <div className="flex-grow min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <h3
                        className={`text-sm text-slate-900 ${
                          !notif.isRead ? "font-bold" : "font-semibold"
                        }`}
                      >
                        {notif.title}
                      </h3>
                      <span className="text-[11px] text-slate-400">
                        {new Date(notif.createdAt).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">{notif.body}</p>

                    {/* Actions */}
                    <div className="flex justify-end gap-2 mt-3">
                      {!notif.isRead ? (
                        <button
                          onClick={(e) => handleMarkAsRead(notif.id, e)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
                        >
                          <Check className="h-3 w-3" />
                          Mark as read
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-400 bg-slate-50 rounded-lg">
                          <Eye className="h-3 w-3" />
                          Read
                        </span>
                      )}
                      <button
                        onClick={(e) => handleDelete(notif.id, e)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                      >
                        <Trash2 className="h-3 w-3" />
                        Delete
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Pagination Load More Button */}
            {hasMore && (
              <div className="flex justify-center pt-4">
                <button
                  onClick={() => fetchNotifications(nextCursor)}
                  className="px-6 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-full hover:shadow-sm transition-all duration-200 flex items-center gap-2"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Load more notifications
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
