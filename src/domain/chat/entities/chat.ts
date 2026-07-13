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
  messageType: "text" | "image" | "video" | "pdf";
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
  type: "custom_request" | "bulk_enquiry" | "order";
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
}

export const StartChatInputSchema = z.object({
  chatType: z.enum(["direct", "contextual"]),
  contextId: z.string().uuid().nullable().optional(),
  participantIds: z.array(z.string().uuid()).min(2).max(2),
});

export const SendMessageInputSchema = z.object({
  messageType: z.enum(["text", "image", "video", "pdf"]),
  content: z.string().max(2000, "Message cannot exceed 2000 characters"),
  fileUrl: z.string().url("Invalid file URL").nullable().optional(),
});

export type StartChatInput = z.infer<typeof StartChatInputSchema>;
export type SendMessageInput = z.infer<typeof SendMessageInputSchema>;
