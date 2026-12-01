import { describe, it, expect, vi, beforeEach } from "vitest";
import { MarkMessagesAsRead } from "./MarkMessagesAsRead";
import { ChatRepository } from "@/domain/chat/repositories/chat-repository";
import { ForbiddenError } from "@/domain/shared/errors";

describe("MarkMessagesAsRead UseCase", () => {
  let useCase: MarkMessagesAsRead;
  let mockChatRepo: ChatRepository;

  beforeEach(() => {
    mockChatRepo = {
      createChat: vi.fn(),
      findExistingChat: vi.fn().mockResolvedValue(null),
      getChatById: vi.fn(),
      getInbox: vi.fn(),
      sendMessage: vi.fn(),
      getChatHistory: vi.fn(),
      markAsRead: vi.fn(),
      isParticipant: vi.fn(),
      resolveChatContext: vi.fn(),
    };
    useCase = new MarkMessagesAsRead(mockChatRepo);
  });

  it("should throw ForbiddenError if marker is not a participant in the chat", async () => {
    vi.mocked(mockChatRepo.isParticipant).mockResolvedValue(false);

    await expect(
      useCase.execute({
        chatId: "chat-1",
        userId: "user-1",
      })
    ).rejects.toThrow(ForbiddenError);
  });

  it("should successfully trigger repository markAsRead", async () => {
    vi.mocked(mockChatRepo.isParticipant).mockResolvedValue(true);
    vi.mocked(mockChatRepo.markAsRead).mockResolvedValue(undefined);

    await useCase.execute({
      chatId: "chat-1",
      userId: "user-1",
    });

    expect(mockChatRepo.markAsRead).toHaveBeenCalledWith("chat-1", "user-1");
  });
});
