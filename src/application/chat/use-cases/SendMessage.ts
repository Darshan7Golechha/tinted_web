import { ChatRepository } from "@/domain/chat/repositories/chat-repository";
import { Message, SendMessageInputSchema } from "@/domain/chat/entities/chat";
import { ValidationError, ForbiddenError } from "@/domain/shared/errors";
import { sanitizeText } from "@/infrastructure/utils/sanitize";

export interface SendMessageRequest {
  chatId: string;
  senderId: string;
  messageType: "text" | "image" | "video" | "pdf";
  content: string;
  fileUrl?: string | null;
}

export class SendMessage {
  constructor(private readonly chatRepository: ChatRepository) {}

  async execute(request: SendMessageRequest): Promise<Message> {
    const { chatId, senderId, messageType, content, fileUrl } = request;

    // 1. Verify user is participant of the chat
    const isMember = await this.chatRepository.isParticipant(chatId, senderId);
    if (!isMember) {
      throw new ForbiddenError("You are not a participant in this chat.");
    }

    // 2. Validate input format
    const parsed = SendMessageInputSchema.safeParse({
      messageType,
      content,
      fileUrl,
    });

    if (!parsed.success) {
      throw new ValidationError("Invalid message data", parsed.error.flatten().fieldErrors);
    }

    // 3. Size and type validation checks
    const trimmedContent = content.trim();
    if (messageType === "text" && trimmedContent.length === 0) {
      throw new ValidationError("Text messages cannot be empty", {
        content: ["Message content is required for text messages."],
      });
    }

    if (messageType !== "text" && (!fileUrl || fileUrl.trim() === "")) {
      throw new ValidationError("Attachment URL required", {
        fileUrl: ["File URL is required for media attachments."],
      });
    }

    // 4. Sanitize input text (strip HTML/scripts)
    const sanitizedContent = sanitizeText(trimmedContent);

    // 5. Save message in database
    return await this.chatRepository.sendMessage(
      chatId,
      senderId,
      messageType,
      sanitizedContent,
      fileUrl || null
    );
  }
}
