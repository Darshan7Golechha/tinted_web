import { Chat, Message, ChatPreview, ChatContext } from "../entities/chat";

export interface ChatRepository {
  createChat(
    id: string,
    chatType: "direct" | "contextual",
    contextId: string | null,
    participantIds: string[]
  ): Promise<Chat>;

  getChatById(chatId: string): Promise<Chat | null>;

  getInbox(
    userId: string,
    limit: number,
    cursor?: string
  ): Promise<{
    chats: ChatPreview[];
    hasMore: boolean;
    nextCursor?: string;
    totalUnread: number;
  }>;

  sendMessage(
    chatId: string,
    senderId: string,
    messageType: Message["messageType"],
    content: string,
    fileUrl: string | null
  ): Promise<Message>;

  getChatHistory(
    chatId: string,
    limit: number,
    cursor?: string
  ): Promise<{
    messages: Message[];
    hasMore: boolean;
    nextCursor?: string;
  }>;

  markAsRead(chatId: string, userId: string): Promise<void>;

  isParticipant(chatId: string, userId: string): Promise<boolean>;

  resolveChatContext(contextId: string): Promise<ChatContext | null>;

  findExistingChat(user1Id: string, user2Id: string): Promise<Chat | null>;
}
