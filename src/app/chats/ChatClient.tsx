"use client";

import { useState, useEffect, useRef } from "react";
import { createClient } from "@/infrastructure/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  MessageSquare,
  Send,
  Paperclip,
  Image as ImageIcon,
  FileText,
  Video as VideoIcon,
  ArrowLeft,
  AlertCircle,
  Calendar,
  DollarSign,
  Package,
  Sparkles,
  Pin,
  Clock,
  ChevronDown,
  ChevronUp,
  Check,
  CheckCheck,
  CheckCircle,
  Loader2,
  Download,
  ExternalLink,
  X
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { Message, ChatPreview, ChatContext } from "@/domain/chat/entities/chat";

interface ChatClientProps {
  currentUserId: string;
  currentUserRole: string;
  currentUserFullName: string;
}

export default function ChatClient({
  currentUserId,
  currentUserRole,
  currentUserFullName
}: ChatClientProps) {
  const router = useRouter();
  const supabase = createClient();

  const [inbox, setInbox] = useState<ChatPreview[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [context, setContext] = useState<ChatContext | null>(null);
  
  // Loading & Pagination States
  const [loadingInbox, setLoadingInbox] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [hasMoreInbox, setHasMoreInbox] = useState(false);
  const [nextInboxCursor, setNextInboxCursor] = useState<string | undefined>(undefined);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [nextMessagesCursor, setNextMessagesCursor] = useState<string | undefined>(undefined);
  const [totalUnread, setTotalUnread] = useState(0);

  // Input & Upload States
  const [messageInput, setMessageInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  
  // UI State
  const [isContextExpanded, setIsContextExpanded] = useState(true);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const handleUpdateCustomRequestStatus = async (status: "fulfilled" | "cancelled") => {
    if (!context || context.type !== "custom_request") return;
    setIsUpdatingStatus(true);
    try {
      const res = await fetch(`/api/custom-requests/${context.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setContext((prev) => (prev ? { ...prev, status } : null));
      } else {
        const json = await res.json();
        alert(json.error?.message || "Failed to update request status.");
      }
    } catch (err) {
      console.error(err);
      alert("Failed to communicate with server.");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Custom Proposal Modal & Handler States
  const [showProposalModal, setShowProposalModal] = useState(false);
  const [proposalPrice, setProposalPrice] = useState("");
  const [proposalDeliveryDate, setProposalDeliveryDate] = useState("");
  const [proposalImages, setProposalImages] = useState<string[]>([]);
  const [proposalNewImage, setProposalNewImage] = useState("");
  const [proposalNotes, setProposalNotes] = useState("");
  const [isSubmittingProposal, setIsSubmittingProposal] = useState(false);
  const [proposalActionId, setProposalActionId] = useState<string | null>(null);

  const handleCreateProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!context || context.type !== "custom_request" || !activeChatId) return;
    if (!proposalPrice || parseFloat(proposalPrice) <= 0) {
      alert("Please enter a valid proposal price.");
      return;
    }
    if (!proposalDeliveryDate) {
      alert("Please select an estimated delivery date.");
      return;
    }

    setIsSubmittingProposal(true);
    try {
      const res = await fetch(`/api/custom-requests/${context.id}/proposals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          price: parseFloat(proposalPrice),
          estimated_delivery_date: proposalDeliveryDate,
          images: proposalImages,
          notes: proposalNotes,
          chat_id: activeChatId,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        alert(json.error?.message || "Failed to create proposal.");
        return;
      }

      setShowProposalModal(false);
      setProposalPrice("");
      setProposalDeliveryDate("");
      setProposalImages([]);
      setProposalNotes("");
      fetchHistory(activeChatId);
    } catch (err) {
      console.error(err);
      alert("An error occurred while creating proposal.");
    } finally {
      setIsSubmittingProposal(false);
    }
  };

  const handleProposalStatus = async (proposalId: string, status: "accepted" | "declined") => {
    setProposalActionId(proposalId);
    try {
      const res = await fetch(`/api/custom-proposals/${proposalId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      const json = await res.json();
      if (!res.ok) {
        alert(json.error?.message || "Failed to update proposal status.");
        return;
      }

      if (activeChatId) fetchHistory(activeChatId);
    } catch (err) {
      console.error(err);
      alert("Failed to communicate with server.");
    } finally {
      setProposalActionId(null);
    }
  };

  const handlePayProposal = async (proposalId: string) => {
    setProposalActionId(proposalId);
    try {
      const res = await fetch(`/api/custom-proposals/${proposalId}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      const json = await res.json();
      if (!res.ok) {
        alert(json.error?.message || "Failed to process proposal payment.");
        return;
      }

      if (json.data?.orderId) {
        if (activeChatId) fetchHistory(activeChatId);
        router.push(`/orders/${json.data.orderId}`);
      }
    } catch (err) {
      console.error(err);
      alert("An error occurred during payment processing.");
    } finally {
      setProposalActionId(null);
    }
  };

  // Bulk Quote Modal & Handler States
  const [showBulkQuoteModal, setShowBulkQuoteModal] = useState(false);
  const [activeBulkRequest, setActiveBulkRequest] = useState<{
    id: string;
    productTitle: string;
    quantity: number;
    targetBudget?: number;
  } | null>(null);
  const [bulkUnitPrice, setBulkUnitPrice] = useState("");
  const [bulkQuantity, setBulkQuantity] = useState("");
  const [bulkCustomizationIncluded, setBulkCustomizationIncluded] = useState(true);
  const [bulkCustomizationNotes, setBulkCustomizationNotes] = useState("");
  const [bulkShippingCost, setBulkShippingCost] = useState("0");
  const [bulkValidUntil, setBulkValidUntil] = useState("");
  const [isSubmittingBulkQuote, setIsSubmittingBulkQuote] = useState(false);
  const [bulkActionId, setBulkActionId] = useState<string | null>(null);

  const handleCreateBulkQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetRequestId = activeBulkRequest?.id || context?.id;
    if (!targetRequestId || !activeChatId) return;

    if (!bulkUnitPrice || parseFloat(bulkUnitPrice) <= 0) {
      alert("Please enter a valid unit price.");
      return;
    }
    const qty = parseInt(bulkQuantity || activeBulkRequest?.quantity?.toString() || context?.quantity?.toString() || "1", 10);
    if (isNaN(qty) || qty <= 0) {
      alert("Please enter a valid quantity.");
      return;
    }
    if (!bulkValidUntil) {
      alert("Please select a validity date for the quote.");
      return;
    }

    setIsSubmittingBulkQuote(true);
    try {
      const res = await fetch(`/api/bulk-requests/${targetRequestId}/quotes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          unitPrice: parseFloat(bulkUnitPrice),
          quantity: qty,
          customizationIncluded: bulkCustomizationIncluded,
          customizationNotes: bulkCustomizationNotes.trim() || null,
          shippingCost: parseFloat(bulkShippingCost) || 0,
          validUntil: bulkValidUntil,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        alert(json.error?.message || "Failed to create bulk quote.");
        return;
      }

      setShowBulkQuoteModal(false);
      setBulkUnitPrice("");
      setBulkQuantity("");
      setBulkCustomizationIncluded(true);
      setBulkCustomizationNotes("");
      setBulkShippingCost("0");
      setBulkValidUntil("");
      if (activeChatId) fetchHistory(activeChatId);
    } catch (err) {
      console.error(err);
      alert("An error occurred while creating bulk quote.");
    } finally {
      setIsSubmittingBulkQuote(false);
    }
  };

  const handleAcceptBulkQuote = async (quoteId: string) => {
    setBulkActionId(quoteId);
    try {
      const res = await fetch(`/api/bulk-quotes/${quoteId}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      const json = await res.json();
      if (!res.ok) {
        alert(json.error?.message || "Failed to accept quote.");
        return;
      }

      if (activeChatId) fetchHistory(activeChatId);
    } catch (err) {
      console.error(err);
      alert("An error occurred while accepting quote.");
    } finally {
      setBulkActionId(null);
    }
  };

  const handleCheckoutBulkQuote = async (quoteId: string) => {
    router.push(`/checkout?bulkQuoteId=${quoteId}`);
  };

  const handleRejectBulkRequest = async () => {
    if (!context || context.type !== "bulk_request") return;
    if (!confirm("Are you sure you want to reject this bulk order request?")) return;
    try {
      const res = await fetch(`/api/bulk-requests/${context.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "REJECTED" }),
      });
      if (res.ok) {
        if (activeChatId) fetchHistory(activeChatId);
      } else {
        const json = await res.json();
        alert(json.error?.message || "Failed to reject request.");
      }
    } catch (err) {
      console.error(err);
      alert("Failed to communicate with server.");
    }
  };
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 1. Fetch Inbox on mount
  useEffect(() => {
    fetchInbox().then(() => {
      const params = new URLSearchParams(window.location.search);
      const chatIdParam = params.get("chatId");
      if (chatIdParam) {
        setActiveChatId(chatIdParam);
      }
    });
  }, []);

  const fetchInbox = async (cursor?: string) => {
    try {
      if (!cursor) setLoadingInbox(true);
      const url = new URL("/api/chats", window.location.origin);
      url.searchParams.set("limit", "25");
      if (cursor) url.searchParams.set("cursor", cursor);

      const res = await fetch(url.toString());
      if (!res.ok) throw new Error("Failed to fetch inbox");
      const json = await res.json();

      if (cursor) {
        setInbox((prev) => [...prev, ...json.data]);
      } else {
        setInbox(json.data);
      }

      setHasMoreInbox(json.meta.hasMore);
      setNextInboxCursor(json.meta.nextCursor);
      setTotalUnread(json.meta.totalUnread);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingInbox(false);
    }
  };

  // 2. Fetch active chat history when selected
  useEffect(() => {
    if (activeChatId) {
      fetchHistory(activeChatId);
      markAsRead(activeChatId);
    } else {
      setMessages([]);
      setContext(null);
    }
  }, [activeChatId]);

  const fetchHistory = async (chatId: string, cursor?: string) => {
    try {
      if (!cursor) setLoadingMessages(true);
      const url = new URL(`/api/chats/${chatId}/messages`, window.location.origin);
      url.searchParams.set("limit", "30");
      if (cursor) url.searchParams.set("cursor", cursor);

      const res = await fetch(url.toString());
      if (!res.ok) throw new Error("Failed to fetch messages");
      const json = await res.json();

      if (cursor) {
        setMessages((prev) => [...prev, ...json.data]);
      } else {
        setMessages(json.data);
        if (!cursor) {
          // Scroll to bottom on initial load
          setTimeout(() => scrollChatToBottom(), 50);
        }
      }

      setHasMoreMessages(json.meta.hasMore);
      setNextMessagesCursor(json.meta.nextCursor);
      
      if (json.context) {
        setContext(json.context);
      } else {
        setContext(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMessages(false);
    }
  };

  const markAsRead = async (chatId: string) => {
    try {
      const res = await fetch(`/api/chats/${chatId}/read`, { method: "POST" });
      if (res.ok) {
        // Reset unread count for current active chat in local state
        setInbox((prev) =>
          prev.map((c) => (c.id === chatId ? { ...c, unreadCount: 0 } : c))
        );
        // Refresh total unread count
        const total = inbox.reduce((acc, c) => acc + (c.id === chatId ? 0 : c.unreadCount), 0);
        setTotalUnread(total);
        window.dispatchEvent(new CustomEvent("tinted:badge-update", { detail: { type: "chats" } }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 3. Realtime subscriptions (Active Chat & Inbox updates)
  useEffect(() => {
    if (!activeChatId) return;

    const channel = supabase
      .channel(`chat-room-${activeChatId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "chat_messages",
          filter: `chat_id=eq.${activeChatId}`,
        },
        (payload) => {
          const newMsg = payload.new as Record<string, any>;
          setMessages((prev) => {
            // Prevent duplicates
            if (prev.some((m) => m.id === newMsg.id)) return prev;
            return [
              {
                id: newMsg.id,
                chatId: newMsg.chat_id,
                senderId: newMsg.sender_id,
                messageType: newMsg.message_type,
                content: newMsg.content,
                fileUrl: newMsg.file_url,
                isReadByRecipient: newMsg.is_read_by_recipient,
                createdAt: new Date(newMsg.created_at),
              },
              ...prev,
            ];
          });

          // Scroll to bottom
          setTimeout(() => scrollChatToBottom(), 50);

          // Mark read if it came from the partner
          if (newMsg.sender_id !== currentUserId) {
            markAsRead(activeChatId);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeChatId, currentUserId]);

  useEffect(() => {
    const channel = supabase
      .channel("inbox-updates")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "chats",
        },
        (payload) => {
          const updatedChat = payload.new as Record<string, any>;
          setInbox((prev) => {
            const exists = prev.some((c) => c.id === updatedChat.id);
            if (!exists) {
              // Fetch inbox from scratch to pull newly started chat
              fetchInbox();
              return prev;
            }
            return prev
              .map((c) =>
                c.id === updatedChat.id
                  ? {
                      ...c,
                      lastMessage: updatedChat.last_message,
                      lastMessageAt: new Date(updatedChat.last_message_at),
                    }
                  : c
              )
              .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "chat_participants",
          filter: `user_id=eq.${currentUserId}`,
        },
        (payload) => {
          const updatedPart = payload.new as Record<string, any>;
          setInbox((prev) =>
            prev.map((c) =>
              c.id === updatedPart.chat_id
                ? { ...c, unreadCount: updatedPart.unread_count }
                : c
            )
          );
          // Recalculate total unread
          fetch(`/api/chats`)
            .then((res) => res.json())
            .then((json) => {
              if (json.meta) {
                setTotalUnread(json.meta.totalUnread);
                window.dispatchEvent(new CustomEvent("tinted:badge-update", { detail: { type: "chats" } }));
              }
            });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUserId]);

  const scrollChatToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // 4. Handle text message send
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeChatId || !messageInput.trim() || isSending) return;

    setIsSending(true);
    const content = messageInput;
    setMessageInput("");

    try {
      const res = await fetch(`/api/chats/${activeChatId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messageType: "text",
          content: content,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || "Failed to send message.");
      } else {
        const json = await res.json();
        const newMsg = json.data;
        setMessages((prev) => {
          if (prev.some((m) => m.id === newMsg.id)) return prev;
          return [
            {
              ...newMsg,
              createdAt: new Date(newMsg.createdAt),
            },
            ...prev,
          ];
        });
        setTimeout(() => scrollChatToBottom(), 50);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSending(false);
    }
  };

  // 5. Handle media upload & send
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeChatId) return;

    // Validate size gates local
    let mappedType: "image" | "video" | "pdf" | null = null;
    if (file.type.startsWith("image/")) mappedType = "image";
    else if (file.type.startsWith("video/")) mappedType = "video";
    else if (file.type === "application/pdf") mappedType = "pdf";

    if (!mappedType) {
      alert("Unsupported file type. Accepted: JPEG, PNG, MP4, MOV, and PDF.");
      return;
    }

    const limits = { image: 10, video: 50, pdf: 20 };
    const limitMb = limits[mappedType];
    if (file.size > limitMb * 1024 * 1024) {
      alert(`File size exceeds limit. Maximum allowed size is ${limitMb}MB.`);
      return;
    }

    setIsUploading(true);
    setUploadProgress(`Uploading ${file.name}...`);

    try {
      // 1. Upload to storage
      const formData = new FormData();
      formData.append("file", file);
      formData.append("chatId", activeChatId);

      const uploadRes = await fetch("/api/upload/chat-media", {
        method: "POST",
        body: formData,
      });

      if (!uploadRes.ok) {
        const err = await uploadRes.json();
        throw new Error(err.error || "File upload failed.");
      }

      const uploadResult = await uploadRes.json();
      const fileUrl = uploadResult.url;

      // 2. Send message linking fileUrl
      const sendRes = await fetch(`/api/chats/${activeChatId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messageType: mappedType,
          content: `Sent an attachment: ${file.name}`,
          fileUrl,
        }),
      });

      if (!sendRes.ok) {
        const err = await sendRes.json();
        throw new Error(err.error || "Failed to submit message attachment.");
      } else {
        const json = await sendRes.json();
        const newMsg = json.data;
        setMessages((prev) => {
          if (prev.some((m) => m.id === newMsg.id)) return prev;
          return [
            {
              ...newMsg,
              createdAt: new Date(newMsg.createdAt),
            },
            ...prev,
          ];
        });
        setTimeout(() => scrollChatToBottom(), 50);
      }
    } catch (err: any) {
      alert(err.message || "An upload error occurred.");
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Helper formatting dates
  const formatTime = (dateInput: Date | string) => {
    const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const formatInboxDate = (dateInput: Date | string) => {
    const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return formatTime(date);
    } else if (date.toDateString() === yesterday.toDateString()) {
      return "Yesterday";
    } else {
      return date.toLocaleDateString([], { month: "short", day: "numeric" });
    }
  };

  const getPartnerBadgeStyles = (role: string) => {
    switch (role) {
      case "seller":
        return "bg-purple-50 text-purple-700 border-purple-200";
      case "corporate":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "admin":
        return "bg-rose-50 text-rose-700 border-rose-200";
      default:
        return "bg-sky-50 text-sky-700 border-sky-200";
    }
  };

  const filteredInbox = inbox.filter((c) =>
    c.partner.fullName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeChat = inbox.find((c) => c.id === activeChatId);

  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-xl overflow-hidden h-[800px] flex">
      
      {/* ── Inbox Sidebar ── */}
      <div
        className={`w-full md:w-80 flex-shrink-0 flex flex-col border-r border-gray-150 backdrop-blur-md bg-white/70 ${
          activeChatId ? "hidden md:flex" : "flex"
        }`}
      >
        <div className="p-4 border-b border-gray-150 space-y-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={() => router.back()}
                className="h-8 w-8 rounded-xl border-gray-200 text-gray-600 hover:text-gray-900"
                title="Go back"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <h2 className="text-xl font-bold font-display text-gray-900 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-indigo-500" />
                Messages
              </h2>
            </div>
            {totalUnread > 0 && (
              <span className="bg-indigo-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                {totalUnread} new
              </span>
            )}
          </div>
          <Input
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="rounded-xl border-gray-200 bg-gray-50/50"
          />
        </div>

        {/* Scrollable list */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-50">
          {loadingInbox ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-400 space-y-2">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
              <span className="text-xs">Loading inbox...</span>
            </div>
          ) : filteredInbox.length === 0 ? (
            <div className="text-center py-12 text-gray-400 text-xs">
              No conversations found.
            </div>
          ) : (
            filteredInbox.map((chat) => {
              const isActive = chat.id === activeChatId;
              const hasUnread = chat.unreadCount > 0;
              return (
                <div
                  key={chat.id}
                  onClick={() => setActiveChatId(chat.id)}
                  className={`p-4 flex items-start gap-3 cursor-pointer transition-all hover:bg-gray-50/80 ${
                    isActive ? "bg-indigo-50/50 hover:bg-indigo-50/70 border-l-4 border-indigo-600" : ""
                  }`}
                >
                  {/* Avatar with fallback */}
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-sm shadow-inner flex-shrink-0">
                    {chat.partner.fullName.charAt(0)}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex justify-between items-baseline">
                      <h3 className={`text-sm truncate font-semibold text-gray-900`}>
                        {chat.partner.fullName}
                      </h3>
                      <span className="text-[10px] text-gray-400">
                        {formatInboxDate(chat.lastMessageAt)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 border rounded font-bold ${getPartnerBadgeStyles(
                          chat.partner.role
                        )}`}
                      >
                        {chat.partner.role}
                      </span>
                    </div>

                    <p className={`text-xs truncate ${hasUnread ? "text-gray-900 font-semibold" : "text-gray-500"}`}>
                      {chat.lastMessage || "No messages yet"}
                    </p>
                  </div>

                  {hasUnread && (
                    <span className="w-5 h-5 bg-indigo-600 text-white font-bold text-[10px] rounded-full flex items-center justify-center flex-shrink-0 animate-pulse mt-1">
                      {chat.unreadCount}
                    </span>
                  )}
                </div>
              );
            })
          )}

          {hasMoreInbox && (
            <div className="p-3 text-center">
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchInbox(nextInboxCursor)}
                className="text-xs py-1"
              >
                Load More
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* ── Chat Stream Area ── */}
      <div className={`flex-1 flex flex-col h-full bg-gray-50/30 ${!activeChatId ? "hidden md:flex" : "flex"}`}>
        {activeChat ? (
          <>
            {/* Header */}
            <div className="bg-white border-b border-gray-150 p-4 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setActiveChatId(null)}
                  className="md:hidden rounded-xl border-gray-200"
                >
                  <ArrowLeft className="w-4 h-4" />
                </Button>
                <div>
                  <h3 className="font-bold text-gray-900 flex items-center gap-1.5">
                    {activeChat.partner.fullName}
                    <span
                      className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 border rounded font-bold ${getPartnerBadgeStyles(
                        activeChat.partner.role
                      )}`}
                    >
                      {activeChat.partner.role}
                    </span>
                  </h3>
                  <span className="text-[10px] text-gray-400">Direct Message</span>
                </div>
              </div>
            </div>

            {/* Pinned Context Card */}
            {context && (
              <div className="bg-gradient-to-r from-slate-50 via-indigo-50/30 to-slate-50 border-b border-slate-200/80 p-4 sm:p-5 transition-all">
                <div className="flex justify-between items-center mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-sm">
                      <Pin className="w-3.5 h-3.5 stroke-[2.5]" />
                    </div>
                    <span className="text-xs font-bold text-slate-800 tracking-wider uppercase">
                      Pinned Context • {context.type.replace("_", " ")}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setIsContextExpanded(!isContextExpanded)}
                    className="w-7 h-7 rounded-lg border-slate-200 text-slate-600 bg-white hover:bg-slate-50 shadow-xs"
                  >
                    {isContextExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </Button>
                </div>

                {isContextExpanded && (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
                    {context.type === "custom_request" && (
                      <div className="space-y-4">
                        {/* Top row: Category & Status badges on left, Mark as Fulfilled button on right */}
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/80">
                              {context.category || "Custom Order"}
                            </span>
                            {context.status === "fulfilled" ? (
                              <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5">
                                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> Request Fulfilled
                              </span>
                            ) : context.status === "cancelled" ? (
                              <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                                Cancelled
                              </span>
                            ) : (
                              <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                                Active Broadcast
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {currentUserRole === "seller" && context.status !== "fulfilled" && context.status !== "cancelled" && (
                              <Button
                                size="sm"
                                onClick={() => setShowProposalModal(true)}
                                className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-xl text-xs font-extrabold px-4 py-2 shadow-md shrink-0 flex items-center gap-1.5 transition-all animate-in zoom-in-95"
                              >
                                <Sparkles className="w-3.5 h-3.5" /> Create Proposal
                              </Button>
                            )}

                            {currentUserRole === "buyer" && context.status !== "fulfilled" && context.status !== "cancelled" && (
                              <Button
                                size="sm"
                                onClick={() => handleUpdateCustomRequestStatus("fulfilled")}
                                disabled={isUpdatingStatus}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold px-4 py-2 shadow-sm shrink-0 flex items-center gap-1.5 transition-colors"
                              >
                                {isUpdatingStatus ? (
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

                        {/* Title & Description */}
                        <div className="space-y-1.5 pt-1">
                          <h4 className="text-base sm:text-lg font-bold font-display text-slate-900 leading-snug">
                            {context.title}
                          </h4>
                          {context.description && (
                            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl">
                              {context.description}
                            </p>
                          )}
                        </div>

                        {/* Bottom Metadata Bar */}
                        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-150 text-xs font-semibold text-slate-700">
                          {(context.budgetMin || context.budgetMax) && (
                            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-800">
                              <span className="text-emerald-600 font-bold text-sm">₹</span>
                              <span>Budget: ₹{context.budgetMin || 0} - ₹{context.budgetMax || "Flexible"}</span>
                            </div>
                          )}
                          {context.deadline && (
                            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-800">
                              <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                              <span>Required By: {new Date(context.deadline).toLocaleDateString()}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {context.type === "bulk_request" && (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                              Bulk Request
                            </span>
                            <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                              Status: {context.status}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            {currentUserRole === "seller" && !["PAID", "COMPLETED", "CANCELLED", "REJECTED"].includes(context.status || "") && (
                              <>
                                <Button
                                  size="sm"
                                  onClick={() => handleRejectBulkRequest()}
                                  variant="outline"
                                  className="rounded-xl text-xs font-semibold border-rose-200 text-rose-700 hover:bg-rose-50"
                                >
                                  Reject Request
                                </Button>
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    setBulkQuantity(context.quantity?.toString() || "10");
                                    setShowBulkQuoteModal(true);
                                  }}
                                  className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs font-extrabold px-4 py-2 shadow-md shrink-0 flex items-center gap-1.5"
                                >
                                  <Sparkles className="w-3.5 h-3.5" /> Create Quote
                                </Button>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <h4 className="text-base sm:text-lg font-bold font-display text-slate-900 leading-snug">
                            {context.productTitle || context.title}
                          </h4>
                          {context.customizationDetails && (
                            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl">
                              <strong>Customization:</strong> {context.customizationDetails}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-150 text-xs font-semibold text-slate-700">
                          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-800">
                            <Package className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Quantity: {context.quantity} units</span>
                          </div>
                          {context.targetBudget && (
                            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-800">
                              <span className="text-emerald-600 font-bold text-sm">₹</span>
                              <span>Target Budget: ₹{context.targetBudget.toLocaleString("en-IN")}</span>
                            </div>
                          )}
                          {context.requiredDeliveryDate && (
                            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-800">
                              <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                              <span>Required By: {new Date(context.requiredDeliveryDate).toLocaleDateString()}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {context.type === "bulk_enquiry" && (
                      <div className="space-y-2">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider">Bulk Enquiry</span>
                            <h4 className="text-sm font-bold text-gray-900 mt-0.5">Category: {context.category}</h4>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4 text-xs font-medium text-gray-600 pt-1">
                          <div>
                            <span className="text-gray-400">Quantity:</span> {context.quantity} units
                          </div>
                          {context.budgetPerUnit && (
                            <div>
                              <span className="text-gray-400">Target Budget:</span> ₹{context.budgetPerUnit}/unit
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {context.type === "order" && (
                      <div className="space-y-2">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider">Linked Order Reference</span>
                            <h4 className="text-sm font-bold text-gray-900 mt-0.5">Total Amount: ₹{context.totalPrice}</h4>
                          </div>
                          <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase">
                            {context.status}
                          </span>
                        </div>
                        <Button asChild size="sm" variant="outline" className="rounded-xl border-gray-300 text-xs">
                          <a href={`/orders`} className="flex items-center gap-1">
                            View Order Details <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Messages Feed */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 flex flex-col-reverse">
              <div ref={messagesEndRef} />

              {loadingMessages ? (
                <div className="flex justify-center items-center py-6 text-gray-400 gap-1.5 text-xs">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-500" /> Loading messages...
                </div>
              ) : (
                messages.map((msg, index) => {
                  const isOwn = msg.senderId === currentUserId;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isOwn ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`p-3 rounded-2xl max-w-[75%] shadow-sm text-sm ${
                          isOwn
                            ? "bg-indigo-600 text-white rounded-tr-none"
                            : "bg-white text-gray-800 border border-gray-150 rounded-tl-none"
                        }`}
                      >
                        {/* Text Message */}
                        {msg.messageType === "text" && <p>{msg.content}</p>}

                        {/* Image Attachment */}
                        {msg.messageType === "image" && (
                          <div className="space-y-2">
                            <img
                              src={msg.fileUrl || ""}
                              alt="Attachment"
                              className="rounded-lg max-h-48 object-cover cursor-pointer hover:opacity-90 transition-opacity"
                              onClick={() => window.open(msg.fileUrl || "", "_blank")}
                            />
                            <a
                              href={msg.fileUrl || ""}
                              download
                              target="_blank"
                              className={`flex items-center gap-1.5 text-xxs font-bold uppercase tracking-wider ${
                                isOwn ? "text-indigo-200 hover:text-white" : "text-indigo-600 hover:text-indigo-700"
                              }`}
                            >
                              <Download className="w-3.5 h-3.5" /> Save Image
                            </a>
                          </div>
                        )}

                        {/* Video Attachment */}
                        {msg.messageType === "video" && (
                          <div className="space-y-2">
                            <video
                              src={msg.fileUrl || ""}
                              controls
                              className="rounded-lg max-h-48 max-w-full"
                            />
                            <a
                              href={msg.fileUrl || ""}
                              download
                              target="_blank"
                              className={`flex items-center gap-1.5 text-xxs font-bold uppercase tracking-wider ${
                                isOwn ? "text-indigo-200 hover:text-white" : "text-indigo-600 hover:text-indigo-700"
                              }`}
                            >
                              <Download className="w-3.5 h-3.5" /> Save Video
                            </a>
                          </div>
                        )}

                        {/* Custom Proposal Message Card */}
                        {msg.messageType === "proposal" && (
                          <div className="w-full max-w-sm bg-white border border-purple-200/90 rounded-2xl p-4 shadow-md space-y-3 my-1 text-slate-800 text-left font-sans">
                            {(() => {
                              let pData: any = null;
                              try {
                                pData = JSON.parse(msg.content);
                              } catch {
                                return <p className="text-xs text-rose-500 font-bold">Invalid proposal format</p>;
                              }

                              const isBuyer = currentUserRole === "buyer";
                              const isSeller = currentUserRole === "seller";
                              const isPendingAction = proposalActionId === pData.proposalId;

                              return (
                                <>
                                  {/* Header */}
                                  <div className="flex items-center justify-between border-b border-purple-100 pb-2">
                                    <div className="flex items-center gap-1.5">
                                      <Sparkles className="w-4 h-4 text-purple-600" />
                                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-purple-950">
                                        Custom Proposal Offer
                                      </span>
                                    </div>
                                    {pData.status === "pending" && (
                                      <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                                        Pending
                                      </span>
                                    )}
                                    {pData.status === "accepted" && (
                                      <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                        Accepted
                                      </span>
                                    )}
                                    {pData.status === "declined" && (
                                      <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                                        Declined
                                      </span>
                                    )}
                                    {pData.status === "paid" && (
                                      <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                                        <CheckCircle className="w-3 h-3 text-emerald-600" /> Paid
                                      </span>
                                    )}
                                  </div>

                                  {/* Title & Offered Price */}
                                  <div className="space-y-1">
                                    <div className="flex justify-between items-baseline gap-2">
                                      <h4 className="font-bold text-xs text-slate-900 leading-snug">{pData.title}</h4>
                                      <span className="text-base font-extrabold text-indigo-700 bg-indigo-50 border border-indigo-150 px-2.5 py-0.5 rounded-xl shrink-0">
                                        ₹{pData.price?.toLocaleString("en-IN")}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-slate-500">
                                      Quantity: <strong className="text-slate-800">{pData.quantity || 1} unit(s)</strong> · Category: <strong className="text-slate-800">{pData.category}</strong>
                                    </p>
                                  </div>

                                  {/* Delivery Date */}
                                  {pData.estimatedDeliveryDate && (
                                    <div className="flex items-center gap-1.5 text-[11px] text-purple-900 bg-purple-50/70 p-2 rounded-xl border border-purple-100/70 font-medium">
                                      <Calendar className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                                      <span>Est. Delivery Date: <strong>{new Date(pData.estimatedDeliveryDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</strong></span>
                                    </div>
                                  )}

                                  {/* Reference Images */}
                                  {pData.images && pData.images.length > 0 && (
                                    <div className="flex gap-2 pt-0.5">
                                      {pData.images.map((img: string, idx: number) => (
                                        <img
                                          key={idx}
                                          src={img}
                                          alt="Proposal sample"
                                          className="w-12 h-12 object-cover rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:opacity-90 transition-opacity"
                                          onClick={() => window.open(img, "_blank")}
                                        />
                                      ))}
                                    </div>
                                  )}

                                  {/* Seller Notes */}
                                  {pData.notes && (
                                    <div className="bg-slate-50 p-2 rounded-xl border border-slate-150 text-[11px]">
                                      <span className="font-bold text-slate-700 text-[9px] uppercase tracking-wider block">Seller Notes</span>
                                      <p className="text-slate-600 italic">"{pData.notes}"</p>
                                    </div>
                                  )}

                                  {/* Interactive Actions */}
                                  <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
                                    {isBuyer && pData.status === "pending" && (
                                      <div className="flex gap-2">
                                        <Button
                                          onClick={() => handleProposalStatus(pData.proposalId, "declined")}
                                          disabled={isPendingAction}
                                          variant="outline"
                                          size="sm"
                                          className="flex-1 rounded-xl text-xs font-semibold border-rose-200 text-rose-700 hover:bg-rose-50"
                                        >
                                          {isPendingAction ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Decline"}
                                        </Button>
                                        <Button
                                          onClick={() => handleProposalStatus(pData.proposalId, "accepted")}
                                          disabled={isPendingAction}
                                          size="sm"
                                          className="flex-1 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                                        >
                                          {isPendingAction ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Accept Proposal"}
                                        </Button>
                                      </div>
                                    )}

                                    {isBuyer && pData.status === "accepted" && (
                                      <Button
                                        onClick={() => handlePayProposal(pData.proposalId)}
                                        disabled={isPendingAction}
                                        size="sm"
                                        className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-xl text-xs font-bold py-2 shadow-md flex items-center justify-center gap-1.5"
                                      >
                                        {isPendingAction ? (
                                          <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Processing...</>
                                        ) : (
                                          <>
                                            💳 Pay Now (₹{pData.price?.toLocaleString("en-IN")})
                                          </>
                                        )}
                                      </Button>
                                    )}

                                    {pData.status === "paid" && (
                                      <Link href={`/orders/${pData.orderId || ""}`} className="w-full">
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          className="w-full rounded-xl text-xs font-semibold border-emerald-300 text-emerald-800 bg-emerald-50/60 hover:bg-emerald-100 flex items-center justify-center gap-1.5"
                                        >
                                          <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> View Order ({pData.orderId?.slice(0, 8)})
                                        </Button>
                                      </Link>
                                    )}

                                    {isSeller && pData.status === "pending" && (
                                      <p className="text-[10px] text-slate-400 italic text-center">Waiting for buyer response...</p>
                                    )}
                                  </div>
                                </>
                              );
                            })()}
                          </div>
                        )}

                        {/* Bulk Request Message Card */}
                        {msg.messageType === "bulk_request" && (
                          <div className="w-full max-w-sm bg-white border border-purple-200 rounded-2xl p-4 shadow-md space-y-3 my-1 text-slate-800 text-left font-sans">
                            {(() => {
                              let bData: any = null;
                              try {
                                bData = JSON.parse(msg.content);
                              } catch {
                                return <p className="text-xs text-rose-500 font-bold">Invalid bulk request format</p>;
                              }
                              return (
                                <>
                                  <div className="flex items-center justify-between border-b border-purple-100 pb-2">
                                    <div className="flex items-center gap-1.5">
                                      <Package className="w-4 h-4 text-purple-600" />
                                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-purple-950">
                                        Bulk Order Enquiry
                                      </span>
                                    </div>
                                    <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                                      {bData.status || "REQUESTED"}
                                    </span>
                                  </div>

                                  <div className="space-y-1">
                                    <h4 className="font-bold text-xs text-slate-900 leading-snug">{bData.productTitle}</h4>
                                    <p className="text-[11px] text-slate-600">
                                      Quantity: <strong className="text-slate-900">{bData.quantity} units</strong>
                                    </p>
                                  </div>

                                  {bData.customizationDetails && (
                                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-150 text-[11px]">
                                      <span className="font-bold text-slate-700 text-[9px] uppercase tracking-wider block">Customization Required</span>
                                      <p className="text-slate-600 mt-0.5">{bData.customizationDetails}</p>
                                    </div>
                                  )}

                                  <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-500 pt-1">
                                    <div>
                                      <span className="text-slate-400 block">Required Delivery:</span>
                                      <strong className="text-slate-800">{bData.requiredDeliveryDate ? new Date(bData.requiredDeliveryDate).toLocaleDateString() : "N/A"}</strong>
                                    </div>
                                    <div>
                                      <span className="text-slate-400 block">Location:</span>
                                      <strong className="text-slate-800">{bData.deliveryLocation}</strong>
                                    </div>
                                  </div>

                                  {bData.targetBudget && (
                                    <div className="text-[11px] font-medium text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-150">
                                      Target Budget: <strong>₹{bData.targetBudget.toLocaleString("en-IN")}</strong>
                                    </div>
                                  )}

                                  {!isOwn && !["PAID", "COMPLETED", "CANCELLED", "REJECTED"].includes(bData.status || "") && (
                                    <div className="pt-2 border-t border-purple-100">
                                      <Button
                                        size="sm"
                                        onClick={() => {
                                          setActiveBulkRequest({
                                            id: bData.bulkRequestId,
                                            productTitle: bData.productTitle,
                                            quantity: bData.quantity,
                                            targetBudget: bData.targetBudget,
                                          });
                                          setBulkQuantity(bData.quantity?.toString() || "10");
                                          setShowBulkQuoteModal(true);
                                        }}
                                        className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold py-2 shadow-sm flex items-center justify-center gap-1.5"
                                      >
                                        <Sparkles className="w-3.5 h-3.5" /> Create & Send Quote
                                      </Button>
                                    </div>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        )}

                        {/* Quote & Quote Revision Card */}
                        {(msg.messageType === "quote" || msg.messageType === "quote_revision") && (
                          <div className="w-full max-w-sm bg-white border-2 border-indigo-200 rounded-2xl p-4 shadow-lg space-y-3 my-1 text-slate-800 text-left font-sans">
                            {(() => {
                              let qData: any = null;
                              try {
                                qData = JSON.parse(msg.content);
                              } catch {
                                return <p className="text-xs text-rose-500 font-bold">Invalid quote format</p>;
                              }

                              const isBuyer = currentUserRole === "buyer";
                              const isActioning = bulkActionId === qData.quoteId;

                              return (
                                <>
                                  <div className="flex items-center justify-between border-b border-indigo-100 pb-2">
                                    <div className="flex items-center gap-1.5">
                                      <Sparkles className="w-4 h-4 text-indigo-600" />
                                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-950">
                                        Quote v{qData.version || 1}
                                      </span>
                                    </div>
                                    <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                      qData.status === "accepted"
                                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                        : qData.status === "superseded"
                                          ? "bg-gray-100 text-gray-500 border border-gray-200"
                                          : qData.status === "expired"
                                            ? "bg-rose-50 text-rose-700 border border-rose-200"
                                            : "bg-indigo-50 text-indigo-700 border border-indigo-200"
                                    }`}>
                                      {qData.status === "sent" ? "Active Offer" : qData.status}
                                    </span>
                                  </div>

                                  <div className="bg-indigo-50/60 p-3 rounded-xl border border-indigo-100 space-y-1.5">
                                    <div className="flex justify-between items-baseline">
                                      <span className="text-xs text-slate-600">{qData.quantity} × ₹{qData.unitPrice?.toLocaleString("en-IN")}</span>
                                      <span className="text-xs font-bold text-slate-800">₹{qData.subtotal?.toLocaleString("en-IN")}</span>
                                    </div>
                                    <div className="flex justify-between items-baseline text-xs text-slate-600">
                                      <span>Shipping Cost:</span>
                                      <span>₹{qData.shippingCost?.toLocaleString("en-IN") || 0}</span>
                                    </div>
                                    <div className="flex justify-between items-baseline pt-1 border-t border-indigo-100 font-extrabold text-sm text-indigo-950">
                                      <span>Total Amount:</span>
                                      <span className="text-base text-indigo-600">₹{qData.totalPrice?.toLocaleString("en-IN")}</span>
                                    </div>
                                  </div>

                                  {qData.customizationNotes && (
                                    <div className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-200">
                                      <strong>Notes:</strong> {qData.customizationNotes}
                                    </div>
                                  )}

                                  {qData.validUntil && (
                                    <div className="flex items-center gap-1 text-[10px] text-slate-500">
                                      <Clock className="w-3 h-3 text-slate-400" />
                                      <span>Valid until: <strong>{new Date(qData.validUntil).toLocaleDateString()}</strong></span>
                                    </div>
                                  )}

                                  {/* Interactive Actions for Quote */}
                                  <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
                                    {isBuyer && qData.status === "sent" && (
                                      <div className="flex gap-2">
                                        <Button
                                          onClick={() => setMessageInput(`Regarding Quote v${qData.version}: `)}
                                          variant="outline"
                                          size="sm"
                                          className="flex-1 rounded-xl text-xs font-semibold border-slate-200 text-slate-700 hover:bg-slate-50"
                                        >
                                          Negotiate
                                        </Button>
                                        <Button
                                          onClick={() => handleAcceptBulkQuote(qData.quoteId)}
                                          disabled={isActioning}
                                          size="sm"
                                          className="flex-1 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                                        >
                                          {isActioning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Accept Quote"}
                                        </Button>
                                      </div>
                                    )}

                                    {isBuyer && qData.status === "accepted" && (
                                      <Button
                                        onClick={() => handleCheckoutBulkQuote(qData.quoteId)}
                                        disabled={isActioning}
                                        size="sm"
                                        className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold py-2 shadow-md flex items-center justify-center gap-1.5"
                                      >
                                        {isActioning ? (
                                          <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Processing...</>
                                        ) : (
                                          <>
                                            💳 Pay Now (₹{qData.totalPrice?.toLocaleString("en-IN")})
                                          </>
                                        )}
                                      </Button>
                                    )}
                                  </div>
                                </>
                              );
                            })()}
                          </div>
                        )}

                        {/* Payment Request Card */}
                        {msg.messageType === "payment_request" && (
                          <div className="w-full max-w-sm bg-gradient-to-br from-emerald-50 via-white to-teal-50 border-2 border-emerald-300 rounded-2xl p-4 shadow-lg space-y-3 my-1 text-slate-800 text-left font-sans">
                            {(() => {
                              let payData: any = null;
                              try {
                                payData = JSON.parse(msg.content);
                              } catch {
                                return <p className="text-xs text-rose-500 font-bold">Invalid payment request format</p>;
                              }

                              const isBuyer = currentUserRole === "buyer";
                              const isActioning = bulkActionId === payData.quoteId;

                              return (
                                <>
                                  <div className="flex items-center justify-between border-b border-emerald-100 pb-2">
                                    <div className="flex items-center gap-1.5">
                                      <CheckCircle className="w-4 h-4 text-emerald-600" />
                                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-950">
                                        Quote Accepted — Payment Pending
                                      </span>
                                    </div>
                                  </div>

                                  <div className="text-center py-2 space-y-1">
                                    <span className="text-xs text-slate-500 block">Total Payable Amount</span>
                                    <span className="text-2xl font-black text-emerald-700">₹{payData.amount?.toLocaleString("en-IN")}</span>
                                  </div>

                                  {isBuyer ? (
                                    <Button
                                      onClick={() => handleCheckoutBulkQuote(payData.quoteId)}
                                      disabled={isActioning}
                                      size="sm"
                                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold py-2.5 shadow-md flex items-center justify-center gap-1.5"
                                    >
                                      {isActioning ? (
                                        <><Loader2 className="w-4 h-4 animate-spin" /> Initializing Payment...</>
                                      ) : (
                                        <>💳 Complete Payment Now</>
                                      )}
                                    </Button>
                                  ) : (
                                    <p className="text-[11px] text-slate-500 italic text-center">Waiting for buyer to complete payment...</p>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        )}

                        {/* Payment Completed / Order Created Card */}
                        {(msg.messageType === "payment_completed" || msg.messageType === "order_created") && (
                          <div className="w-full max-w-sm bg-emerald-50/90 border border-emerald-200 rounded-2xl p-4 shadow-md space-y-2.5 my-1 text-slate-800 text-left font-sans">
                            {(() => {
                              let ordData: any = null;
                              try {
                                ordData = JSON.parse(msg.content);
                              } catch {
                                return <p className="text-xs text-slate-600">{msg.content}</p>;
                              }
                              return (
                                <>
                                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
                                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                                    <span>Payment Successful & Order Created</span>
                                  </div>
                                  {ordData.orderId && (
                                    <Link href={`/orders/${ordData.orderId}`} className="block">
                                      <Button variant="outline" size="sm" className="w-full rounded-xl text-xs font-bold border-emerald-300 text-emerald-800 bg-white hover:bg-emerald-50 flex items-center justify-center gap-1.5">
                                        View Tinted Order (#{ordData.orderId.slice(0, 8)}) <ExternalLink className="w-3.5 h-3.5" />
                                      </Button>
                                    </Link>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        )}

                        {/* System Event & Order Status Update */}
                        {(msg.messageType === "system_event" || msg.messageType === "order_status_update") && (
                          <div className="w-full py-1 text-center">
                            <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-3 py-1 rounded-full border border-slate-200 inline-block">
                              {(() => {
                                try {
                                  const parsed = JSON.parse(msg.content);
                                  return `Status updated to ${parsed.newStatus || parsed.status || "Updated"}`;
                                } catch {
                                  return msg.content;
                                }
                              })()}
                            </span>
                          </div>
                        )}

                        {/* PDF Attachment */}
                        {msg.messageType === "pdf" && (
                          <div className="flex items-center gap-3 p-2 bg-gray-50/50 rounded-lg border border-gray-200/50 text-gray-700">
                            <FileText className="w-8 h-8 text-rose-500 flex-shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs font-bold truncate max-w-[150px]">PDF Document</p>
                              <a
                                href={msg.fileUrl || ""}
                                target="_blank"
                                className="text-indigo-600 hover:text-indigo-700 text-xxs font-bold uppercase tracking-wider block mt-0.5"
                              >
                                Open & View
                              </a>
                            </div>
                            <a
                              href={msg.fileUrl || ""}
                              download
                              target="_blank"
                              className="p-1.5 hover:bg-gray-200 rounded-md transition-colors"
                            >
                              <Download className="w-4 h-4 text-gray-500" />
                            </a>
                          </div>
                        )}
                      </div>

                      {/* Timestamp & Read Indicator */}
                      <div className="flex items-center gap-1 mt-1 text-[10px] text-gray-400 px-1">
                        <span>{formatTime(msg.createdAt)}</span>
                        {isOwn && (
                          msg.isReadByRecipient ? (
                            <CheckCheck className="w-3.5 h-3.5 text-indigo-500" />
                          ) : (
                            <Check className="w-3.5 h-3.5 text-gray-300" />
                          )
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              {hasMoreMessages && (
                <div className="text-center py-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fetchHistory(activeChat.id, nextMessagesCursor)}
                    className="text-xs rounded-xl"
                  >
                    Load older messages
                  </Button>
                </div>
              )}
            </div>

            {/* Input Bar */}
            <form onSubmit={handleSendMessage} className="bg-white border-t border-gray-150 p-4 space-y-3 shadow-inner">
              {isUploading && (
                <div className="flex items-center gap-2 text-xs font-medium text-indigo-600 bg-indigo-50 px-3 py-2 rounded-xl animate-pulse">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {uploadProgress}
                </div>
              )}
              
              <div className="flex items-center gap-3">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  className="hidden"
                  accept="image/jpeg,image/png,video/mp4,video/quicktime,application/pdf"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-xl border-gray-200 flex-shrink-0 text-gray-500 hover:text-gray-900"
                >
                  <Paperclip className="w-4 h-4" />
                </Button>

                <Input
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="Type your message here..."
                  disabled={isSending}
                  className="rounded-xl border-gray-200 focus-visible:ring-indigo-500 focus-visible:ring-1"
                />

                <Button
                  type="submit"
                  disabled={isSending || !messageInput.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl flex-shrink-0 px-4 py-2"
                >
                  {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-gray-400 space-y-3 bg-gray-50/5">
            <div className="w-16 h-16 bg-gray-50 border border-gray-100 rounded-2xl flex items-center justify-center shadow-sm">
              <MessageSquare className="w-8 h-8 text-gray-400" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="font-bold text-gray-900 text-sm">No Chat Selected</h3>
              <p className="text-xs text-gray-500 max-w-[220px]">
                Choose a conversation from the sidebar list to view the history and send messages.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* ── Proposal Creation Modal for Sellers ── */}
      {showProposalModal && context && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-purple-100 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200 font-sans">
            <div className="flex items-center justify-between border-b pb-3 border-gray-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-sm">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-extrabold text-indigo-600 tracking-wider">Artisan Offer</span>
                  <h3 className="text-base font-bold text-gray-900 leading-none">Create Custom Proposal</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowProposalModal(false)}
                className="text-gray-400 hover:text-gray-600 p-1.5 rounded-full hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Request Context Bar */}
            <div className="bg-indigo-50/70 p-3.5 rounded-2xl border border-indigo-100 space-y-1 text-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 block">Pre-filled Request Context</span>
              <p className="font-bold text-indigo-950 text-sm leading-snug">{context.title}</p>
              <p className="text-indigo-800 text-[11px]">
                Category: <strong>{context.category}</strong> · Target Budget: <strong>₹{context.budgetMin || 0} - ₹{context.budgetMax || "Flexible"}</strong>
              </p>
            </div>

            <form onSubmit={handleCreateProposal} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="propPrice" className="font-bold text-gray-800">
                    Offered Total Price (₹) <span className="text-rose-500">*</span>
                  </Label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-gray-400 font-bold">₹</span>
                    <Input
                      id="propPrice"
                      type="number"
                      required
                      min="1"
                      placeholder="e.g. 4500"
                      value={proposalPrice}
                      onChange={(e) => setProposalPrice(e.target.value)}
                      className="pl-7 h-10 text-xs rounded-xl border-gray-200"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="propDelDate" className="font-bold text-gray-800">
                    Est. Delivery Date <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="propDelDate"
                    type="date"
                    required
                    value={proposalDeliveryDate}
                    onChange={(e) => setProposalDeliveryDate(e.target.value)}
                    className="h-10 text-xs rounded-xl border-gray-200"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="propNotes" className="font-bold text-gray-800">
                  Proposal Notes & Included Specifications
                </Label>
                <textarea
                  id="propNotes"
                  rows={3}
                  maxLength={500}
                  placeholder="Specify custom engraving, materials, revisions, or shipping notes..."
                  value={proposalNotes}
                  onChange={(e) => setProposalNotes(e.target.value)}
                  className="flex w-full rounded-xl border border-gray-200 bg-background px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="font-bold text-gray-800">Sample / Reference Image Link (Optional)</Label>
                <Input
                  placeholder="https://..."
                  value={proposalNewImage}
                  onChange={(e) => setProposalNewImage(e.target.value)}
                  onBlur={() => {
                    if (proposalNewImage.trim()) {
                      setProposalImages([proposalNewImage.trim()]);
                    }
                  }}
                  className="h-10 text-xs rounded-xl border-gray-200"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowProposalModal(false)}
                  size="sm"
                  className="rounded-xl text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmittingProposal || !proposalPrice || !proposalDeliveryDate}
                  size="sm"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs px-5 shadow-sm"
                >
                  {isSubmittingProposal ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Send Proposal to Buyer"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Bulk Quote Creation Modal for Sellers ── */}
      {showBulkQuoteModal && (activeBulkRequest || (context && context.type === "bulk_request")) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-purple-100 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200 font-sans">
            <div className="flex items-center justify-between border-b pb-3 border-gray-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center shadow-sm">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-extrabold text-purple-600 tracking-wider">Artisan Quote</span>
                  <h3 className="text-base font-bold text-gray-900 leading-none">Create Bulk Quote</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowBulkQuoteModal(false)}
                className="text-gray-400 hover:text-gray-600 p-1.5 rounded-full hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Request Summary */}
            <div className="bg-purple-50/70 p-3.5 rounded-2xl border border-purple-100 space-y-1 text-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 block">Bulk Request Context</span>
              <p className="font-bold text-purple-950 text-sm leading-snug">
                {activeBulkRequest?.productTitle || context?.productTitle || context?.title || "Bulk Enquiry"}
              </p>
              <p className="text-purple-900 text-[11px]">
                Requested Qty: <strong>{activeBulkRequest?.quantity || context?.quantity} units</strong> · Target Budget: <strong>{(activeBulkRequest?.targetBudget || context?.targetBudget) ? `₹${activeBulkRequest?.targetBudget || context?.targetBudget}` : "Flexible"}</strong>
              </p>
            </div>

            <form onSubmit={handleCreateBulkQuote} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="bulkPrice" className="font-bold text-gray-800">
                    Unit Price (₹) <span className="text-rose-500">*</span>
                  </Label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-gray-400 font-bold">₹</span>
                    <Input
                      id="bulkPrice"
                      type="number"
                      required
                      min="1"
                      step="0.01"
                      placeholder="Price per unit"
                      value={bulkUnitPrice}
                      onChange={(e) => setBulkUnitPrice(e.target.value)}
                      className="pl-7 h-10 text-xs rounded-xl border-gray-200"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="bulkQtyOffer" className="font-bold text-gray-800">
                    Quoted Quantity <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="bulkQtyOffer"
                    type="number"
                    required
                    min="1"
                    placeholder="Units to fulfill"
                    value={bulkQuantity}
                    onChange={(e) => setBulkQuantity(e.target.value)}
                    className="h-10 text-xs rounded-xl border-gray-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="bulkShip" className="font-bold text-gray-800">
                    Shipping Cost (₹)
                  </Label>
                  <Input
                    id="bulkShip"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0"
                    value={bulkShippingCost}
                    onChange={(e) => setBulkShippingCost(e.target.value)}
                    className="h-10 text-xs rounded-xl border-gray-200"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="bulkValid" className="font-bold text-gray-800">
                    Quote Valid Until <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="bulkValid"
                    type="date"
                    required
                    value={bulkValidUntil}
                    onChange={(e) => setBulkValidUntil(e.target.value)}
                    className="h-10 text-xs rounded-xl border-gray-200"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="customInc"
                  checked={bulkCustomizationIncluded}
                  onChange={(e) => setBulkCustomizationIncluded(e.target.checked)}
                  className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                />
                <label htmlFor="customInc" className="font-bold text-gray-800 cursor-pointer">
                  Customization & Branding Included
                </label>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bulkNotes" className="font-bold text-gray-800">
                  Customization Details & Included Services
                </Label>
                <textarea
                  id="bulkNotes"
                  rows={2}
                  maxLength={500}
                  placeholder="Specify packaging details, logo placement, sample proofing..."
                  value={bulkCustomizationNotes}
                  onChange={(e) => setBulkCustomizationNotes(e.target.value)}
                  className="flex w-full rounded-xl border border-gray-200 bg-background px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 resize-none"
                />
              </div>

              {/* Total Calculation Preview */}
              {bulkUnitPrice && bulkQuantity && (
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex justify-between items-center text-xs font-bold text-slate-800">
                  <span>Calculated Total:</span>
                  <span className="text-sm font-extrabold text-purple-700">
                    ₹{((parseFloat(bulkUnitPrice) || 0) * (parseInt(bulkQuantity) || 0) + (parseFloat(bulkShippingCost) || 0)).toLocaleString("en-IN")}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowBulkQuoteModal(false)}
                  size="sm"
                  className="rounded-xl text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmittingBulkQuote || !bulkUnitPrice || !bulkValidUntil}
                  size="sm"
                  className="bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold text-xs px-5 shadow-sm"
                >
                  {isSubmittingBulkQuote ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Send Quote to Buyer"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
