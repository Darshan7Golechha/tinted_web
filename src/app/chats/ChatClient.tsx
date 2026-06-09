"use client";

import { useState, useEffect, useRef } from "react";
import { createClient } from "@/infrastructure/supabase/client";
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
  Clock,
  ChevronDown,
  ChevronUp,
  Check,
  CheckCheck,
  Loader2,
  Download,
  ExternalLink
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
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
          const newMsg = payload.new as any;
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
          const updatedChat = payload.new as any;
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
              .sort((a, b) => b.lastMessageAt.getTime() - a.lastMessageAt.getTime());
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
          const updatedPart = payload.new as any;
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
            <h2 className="text-xl font-bold font-display text-gray-900 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-indigo-500" />
              Messages
            </h2>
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
              <div className="bg-indigo-50/50 border-b border-indigo-100 p-4 transition-all">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-500" />
                    <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider">
                      Context details pinned: {context.type.replace("_", " ")}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setIsContextExpanded(!isContextExpanded)}
                    className="w-6 h-6 rounded-md border-indigo-200 text-indigo-700 bg-white"
                  >
                    {isContextExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </Button>
                </div>

                {isContextExpanded && (
                  <div className="mt-3 bg-white border border-indigo-100/50 rounded-2xl p-4 shadow-sm space-y-3">
                    {context.type === "custom_request" && (
                      <>
                        <div>
                          <h4 className="text-sm font-bold text-gray-900">{context.title}</h4>
                          <p className="text-xs text-gray-500 mt-1 line-clamp-2">{context.description}</p>
                        </div>
                        <div className="flex flex-wrap gap-4 text-xxs font-bold text-gray-400 uppercase tracking-wider">
                          <span className="flex items-center gap-1">
                            <Package className="w-3.5 h-3.5 text-gray-400" /> {context.category}
                          </span>
                          {(context.budgetMin || context.budgetMax) && (
                            <span className="flex items-center gap-0.5">
                              <DollarSign className="w-3.5 h-3.5 text-gray-400" />
                              Budget: ₹{context.budgetMin || 0} - ₹{context.budgetMax || "Flexible"}
                            </span>
                          )}
                          {context.deadline && (
                            <span className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-gray-400" />
                              Due: {new Date(context.deadline).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        {currentUserRole === "seller" && (
                          <Button asChild size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl">
                            <a href={`/orders`} className="flex items-center gap-1 text-xs">
                              Submit Custom Offer <ExternalLink className="w-3 h-3" />
                            </a>
                          </Button>
                        )}
                      </>
                    )}

                    {context.type === "bulk_enquiry" && (
                      <>
                        <div className="space-y-1">
                          <span className="text-[10px] text-gray-400 font-bold uppercase">Bulk Enquiry</span>
                          <h4 className="text-sm font-bold text-gray-900">Category: {context.category}</h4>
                        </div>
                        <div className="grid grid-cols-2 gap-4 text-xs">
                          <div>
                            <span className="text-gray-400 font-medium">Quantity:</span> {context.quantity} units
                          </div>
                          {context.budgetPerUnit && (
                            <div>
                              <span className="text-gray-400 font-medium">Budget:</span> ₹{context.budgetPerUnit}/unit
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    {context.type === "order" && (
                      <>
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[10px] text-gray-400 font-bold uppercase">Order Reference</span>
                            <h4 className="text-sm font-bold text-gray-900 mt-0.5">Total Value: ₹{context.totalPrice}</h4>
                          </div>
                          <span className="bg-green-50 text-green-700 border border-green-200 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                            {context.status}
                          </span>
                        </div>
                        <Button asChild size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl">
                          <a href={`/orders`} className="flex items-center gap-1 text-xs">
                            View Order Progress <ExternalLink className="w-3 h-3" />
                          </a>
                        </Button>
                      </>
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
    </div>
  );
}
