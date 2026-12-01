import { z } from "zod";

export interface Chat {
  id: string;
  chatType: "direct" | "contextual";
  contextId: string | null;
  lastMessage: string | null;
  lastMessageAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatParticipant {
  chatId: string;
  userId: string;
  unreadCount: number;
  createdAt: Date;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  messageType:
    | "text"
    | "image"
    | "video"
    | "pdf"
    | "proposal"
    | "bulk_request"
    | "quote"
    | "quote_revision"
    | "system_event"
    | "payment_request"
    | "payment_completed"
    | "order_created"
    | "order_status_update";
  content: string;
  fileUrl: string | null;
  isReadByRecipient: boolean;
  createdAt: Date;
}

export interface ChatPreview {
  id: string;
  chatType: "direct" | "contextual";
  contextId: string | null;
  lastMessage: string | null;
  lastMessageAt: Date;
  unreadCount: number;
  partner: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
    role: "buyer" | "seller" | "corporate" | "admin";
  };
}

export interface ChatContext {
  id: string;
  type: "custom_request" | "bulk_enquiry" | "bulk_request" | "order";
  title?: string;
  description?: string;
  category?: string;
  quantity?: number;
  budgetMin?: number | null;
  budgetMax?: number | null;
  budgetPerUnit?: number | null;
  totalPrice?: number;
  status?: string;
  deadline?: Date | null;
  createdAt?: Date;
  // Bulk order details
  productId?: string;
  productTitle?: string;
  productThumbnailUrl?: string | null;
  customizationDetails?: string;
  targetBudget?: number | null;
  deliveryLocation?: string;
  additionalRequirements?: string | null;
  requiredDeliveryDate?: Date;
}

export const StartChatInputSchema = z.object({
  chatType: z.enum(["direct", "contextual"]),
  contextId: z.string().uuid().nullable().optional(),
  participantIds: z.array(z.string().uuid()).min(2).max(2),
});

export const SendMessageInputSchema = z.object({
  messageType: z.enum([
    "text",
    "image",
    "video",
    "pdf",
    "proposal",
    "bulk_request",
    "quote",
    "quote_revision",
    "system_event",
    "payment_request",
    "payment_completed",
    "order_created",
    "order_status_update",
  ]),
  content: z.string().max(4000, "Message cannot exceed 4000 characters"),
  fileUrl: z.string().url("Invalid file URL").nullable().optional(),
});

export type StartChatInput = z.infer<typeof StartChatInputSchema>;
export type SendMessageInput = z.infer<typeof SendMessageInputSchema>;
