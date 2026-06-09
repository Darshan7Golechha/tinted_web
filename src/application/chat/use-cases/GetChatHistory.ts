import { ChatRepository } from "@/domain/chat/repositories/chat-repository";
import { Message, ChatContext } from "@/domain/chat/entities/chat";
import { ForbiddenError } from "@/domain/shared/errors";

export interface GetChatHistoryRequest {
  chatId: string;
  userId: string;
  limit: number;
  cursor?: string;
}

export interface GetChatHistoryResponse {
  messages: Message[];
  hasMore: boolean;
  nextCursor?: string;
  context: ChatContext | null;
}

export class GetChatHistory {
  constructor(private readonly chatRepository: ChatRepository) {}

  async execute(request: GetChatHistoryRequest): Promise<GetChatHistoryResponse> {
    const { chatId, userId, limit, cursor } = request;

    // 1. Verify user is participant in the chat
    const isMember = await this.chatRepository.isParticipant(chatId, userId);
    if (!isMember) {
      throw new ForbiddenError("You are not a participant in this chat.");
    }

    // 2. Fetch paginated history from repository
    const history = await this.chatRepository.getChatHistory(chatId, limit, cursor);

    // 3. Fetch context details if chat has contextId
    let context: ChatContext | null = null;
    const chat = await this.chatRepository.getChatById(chatId);
    if (chat && chat.contextId) {
      // The repository implementation can load the context details,
      // or we can fetch them via a dedicated repository.
      // We will design the repository's getChatById or a helper method to resolve the context details,
      // or implement the resolver directly in our Supabase repository.
      // For now, let's look up the context using a method on the repository if it's resolved there.
      // We'll retrieve the context from the repository:
      context = await (this.chatRepository as any).resolveChatContext(chat.contextId);
    }

    return {
      messages: history.messages,
      hasMore: history.hasMore,
      nextCursor: history.nextCursor,
      context,
    };
  }
}
