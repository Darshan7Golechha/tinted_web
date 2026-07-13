import { ChatRepository } from "@/domain/chat/repositories/chat-repository";
import { ForbiddenError } from "@/domain/shared/errors";

export interface MarkMessagesAsReadRequest {
  chatId: string;
  userId: string;
}

export class MarkMessagesAsRead {
  constructor(private readonly chatRepository: ChatRepository) {}

  async execute(request: MarkMessagesAsReadRequest): Promise<void> {
    const { chatId, userId } = request;

    // 1. Verify user is participant in the chat
    const isMember = await this.chatRepository.isParticipant(chatId, userId);
    if (!isMember) {
      throw new ForbiddenError("You are not a participant in this chat.");
    }

    // 2. Mark messages as read and reset unread count in repository
    await this.chatRepository.markAsRead(chatId, userId);
  }
}
