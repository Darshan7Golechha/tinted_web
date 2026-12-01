import crypto from "crypto";
import { ChatRepository } from "@/domain/chat/repositories/chat-repository";
import { Chat, StartChatInputSchema } from "@/domain/chat/entities/chat";
import { ValidationError } from "@/domain/shared/errors";

export interface StartChatRequest {
  chatType: "direct" | "contextual";
  contextId?: string | null;
  participantIds: string[];
}

export class StartChat {
  constructor(private readonly chatRepository: ChatRepository) {}

  async execute(request: StartChatRequest): Promise<{ chat: Chat; isNew: boolean }> {
    // 1. Validate inputs
    const parsed = StartChatInputSchema.safeParse(request);
    if (!parsed.success) {
      throw new ValidationError("Invalid chat parameters", parsed.error.flatten().fieldErrors);
    }

    const { chatType, contextId, participantIds } = parsed.data;

    // 2. Validate participants are not the same user
    if (participantIds[0] === participantIds[1]) {
      throw new ValidationError("Self-chat block", {
        participantIds: ["You cannot start a chat with yourself."],
      });
    }

    // 3. Sort participant IDs alphabetically to ensure order symmetry
    const sortedParticipants = [...participantIds].sort();

    // 4. Check if chat room already exists between these participants
    const existingBetween = await this.chatRepository.findExistingChat(sortedParticipants[0], sortedParticipants[1]);
    if (existingBetween) {
      return { chat: existingBetween, isNew: false };
    }

    const ctxId = contextId || "";
    const combinedString = `${sortedParticipants[0]}:${sortedParticipants[1]}:${chatType}:${ctxId}`;
    const deterministicId = this.generateDeterministicUuid(combinedString);

    const existingChat = await this.chatRepository.getChatById(deterministicId);
    if (existingChat) {
      return { chat: existingChat, isNew: false };
    }

    // 5. Create new chat and map participants
    const chat = await this.chatRepository.createChat(
      deterministicId,
      chatType,
      contextId || null,
      sortedParticipants
    );

    return { chat, isNew: true };
  }

  private generateDeterministicUuid(input: string): string {
    const hash = crypto.createHash("sha1").update(input).digest("hex");
    // Format as UUID structure (8-4-4-4-12)
    return [
      hash.substring(0, 8),
      hash.substring(8, 12),
      // set version to 5 (SHA-1 name-based)
      `5${hash.substring(13, 16)}`,
      // set variant to RFC 4122 (8, 9, a, or b)
      `a${hash.substring(17, 20)}`,
      hash.substring(20, 32),
    ].join("-");
  }
}
