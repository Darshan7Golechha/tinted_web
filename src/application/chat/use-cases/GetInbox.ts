import { ChatRepository } from "@/domain/chat/repositories/chat-repository";
import { ChatPreview } from "@/domain/chat/entities/chat";

export interface GetInboxRequest {
  userId: string;
  limit: number;
  cursor?: string;
}

export interface GetInboxResponse {
  chats: ChatPreview[];
  hasMore: boolean;
  nextCursor?: string;
  totalUnread: number;
}

export class GetInbox {
  constructor(private readonly chatRepository: ChatRepository) {}

  async execute(request: GetInboxRequest): Promise<GetInboxResponse> {
    const { userId, limit, cursor } = request;

    // Fetch inbox chats and metadata from repository
    return await this.chatRepository.getInbox(userId, limit, cursor);
  }
}
