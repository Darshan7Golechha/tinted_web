"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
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
} from "lucide-react";
import { createClient } from "@/infrastructure/supabase/client";
import { Notification } from "@/domain/notifications/entities/Notification";
import { NotificationType } from "@/domain/notifications/value-objects/NotificationType";
import { AnimatePresence, motion } from "framer-motion";

export function NotificationBell() {
  const supabase = createClient();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isOpen, setIsOpen] = useState(false);
  const [animateBadge, setAnimateBadge] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Fetch notifications and unread count
  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications?limit=5");
      if (res.ok) {
        const json = await res.json();
        setNotifications(json.data || []);
        const prevUnread = unreadCount;
        const newUnread = json.meta?.unread_count || 0;
        setUnreadCount(newUnread);

        if (newUnread > prevUnread) {
          setAnimateBadge(true);
          setTimeout(() => setAnimateBadge(false), 1000);
        }
      }
    } catch (err) {
      console.error("Error fetching notifications:", err);
    }
  };

  useEffect(() => {
    // Check if user is authenticated
    const checkUser = async () => {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      setUser(currentUser);
      if (currentUser) {
        fetchNotifications();
      }
    };
    checkUser();

    // Listen to auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
      if (session?.user) {
        fetchNotifications();
      } else {
        setNotifications([]);
        setUnreadCount(0);
      }
    });

    // Handle clicks outside to close the dropdown
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);

    // Listen to custom badge-update events
    const handleBadgeUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<{ type: string }>;
      if (customEvent.detail?.type === "notifications") {
        fetchNotifications();
      }
    };
    window.addEventListener("tinted:badge-update", handleBadgeUpdate);

    return () => {
      subscription.unsubscribe();
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("tinted:badge-update", handleBadgeUpdate);
    };
  }, []);

  // Set up real-time subscription once we have the user
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`notifications-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          fetchNotifications();
          window.dispatchEvent(
            new CustomEvent("tinted:badge-update", { detail: { type: "notifications" } })
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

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
        // Recalculate unread count if the deleted item was unread
        const wasUnread = notifications.find((n) => n.id === id)?.isRead === false;
        if (wasUnread) {
          setUnreadCount((c) => Math.max(0, c - 1));
        }
        fetchNotifications();
        window.dispatchEvent(
          new CustomEvent("tinted:badge-update", { detail: { type: "notifications" } })
        );
      }
    } catch (err) {
      console.error("Error deleting notification:", err);
    }
  };

  const handleNotificationClick = async (notif: Notification) => {
    setIsOpen(false);
    if (!notif.isRead) {
      try {
        await fetch(`/api/notifications/${notif.id}/read`, { method: "PATCH" });
        fetchNotifications();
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
        return <Package className="h-4 w-4 text-indigo-500" />;
      case "order_paid":
        return <CreditCard className="h-4 w-4 text-emerald-500" />;
      case "order_accepted":
        return <CheckCircle className="h-4 w-4 text-emerald-500" />;
      case "order_declined":
        return <XCircle className="h-4 w-4 text-red-500" />;
      case "order_shipped":
        return <Truck className="h-4 w-4 text-amber-500" />;
      case "order_delivered":
        return <Gift className="h-4 w-4 text-emerald-600" />;
      case "review_received":
        return <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />;
      case "review_reply_received":
        return <MessageSquare className="h-4 w-4 text-indigo-500" />;
      case "message_received":
        return <MessageCircle className="h-4 w-4 text-sky-500" />;
      case "kyc_approved":
        return <ShieldCheck className="h-4 w-4 text-emerald-500" />;
      case "kyc_rejected":
        return <ShieldAlert className="h-4 w-4 text-red-500" />;
      case "payout_processed":
        return <DollarSign className="h-4 w-4 text-emerald-500" />;
      case "payout_failed":
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      default:
        return <Bell className="h-4 w-4 text-slate-500" />;
    }
  };

  if (!user) return null;

  return (
    <div className="relative" ref={containerRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-full text-warmwhite/80 hover:text-gold hover:bg-white/10 transition-all duration-200 focus:outline-none"
        aria-label="Notifications"
      >
        <motion.div animate={animateBadge ? { rotate: [0, -15, 15, -15, 15, 0] } : {}}>
          <Bell className="h-5 w-5" />
        </motion.div>
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-gold text-[9px] font-bold text-midnight ring-2 ring-midnight animate-in scale-in duration-300">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-80 sm:w-96 bg-card text-card-foreground rounded-2xl shadow-xl border border-border py-2 z-50 origin-top-right overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-2 border-b border-border flex items-center justify-between">
              <span className="font-semibold text-sm">Notifications</span>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="text-xs font-medium text-primary hover:opacity-80 transition-colors"
                >
                  Mark all as read
                </button>
              )}
            </div>

            {/* List */}
            <div className="max-h-[360px] overflow-y-auto divide-y divide-border">
              {notifications.length === 0 ? (
                <div className="px-4 py-12 flex flex-col items-center justify-center text-muted-foreground">
                  <Inbox className="h-8 w-8 mb-2 stroke-[1.5]" />
                  <p className="text-xs">No notifications yet</p>
                </div>
              ) : (
                notifications.map((notif) => (
                  <div
                    key={notif.id}
                    onClick={() => handleNotificationClick(notif)}
                    className={`px-4 py-3 flex gap-3 hover:bg-accent/50 cursor-pointer transition-colors duration-150 ${
                      !notif.isRead ? "bg-accent/20" : ""
                    }`}
                  >
                    {/* Icon wrapper */}
                    <div className="flex-shrink-0 mt-0.5">
                      <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center border border-border">
                        {getIcon(notif.type)}
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex-grow min-w-0">
                      <div className="flex items-start justify-between gap-1">
                        <p
                          className={`text-xs truncate ${
                            !notif.isRead ? "font-semibold" : "font-medium"
                          }`}
                        >
                          {notif.title}
                        </p>
                        <span className="text-[10px] text-muted-foreground/80 whitespace-nowrap">
                          {new Date(notif.createdAt).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5 leading-relaxed">
                        {notif.body}
                      </p>

                      {/* Action buttons */}
                      <div className="flex justify-end gap-2 mt-2">
                        {!notif.isRead && (
                          <button
                            onClick={(e) => handleMarkAsRead(notif.id, e)}
                            className="p-1 rounded-md text-muted-foreground hover:text-primary hover:bg-accent transition-colors"
                            title="Mark as read"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          onClick={(e) => handleDelete(notif.id, e)}
                          className="p-1 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="px-4 pt-2 pb-1 border-t border-border text-center">
              <Link
                href="/notifications"
                onClick={() => setIsOpen(false)}
                className="text-xs font-semibold text-primary hover:opacity-80 inline-block py-1.5 w-full"
              >
                View all notifications
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
