import { describe, it, expect, vi, beforeEach } from "vitest";
import { SendMessage } from "./SendMessage";
import { ChatRepository } from "@/domain/chat/repositories/chat-repository";
import { ForbiddenError, ValidationError } from "@/domain/shared/errors";

describe("SendMessage UseCase", () => {
  let useCase: SendMessage;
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
    useCase = new SendMessage(mockChatRepo);
  });

  it("should throw ForbiddenError if sender is not a participant in the chat", async () => {
    vi.mocked(mockChatRepo.isParticipant).mockResolvedValue(false);

    await expect(
      useCase.execute({
        chatId: "chat-1",
        senderId: "user-1",
        messageType: "text",
        content: "Hello",
      })
    ).rejects.toThrow(ForbiddenError);
  });

  it("should throw ValidationError if text message content is empty", async () => {
    vi.mocked(mockChatRepo.isParticipant).mockResolvedValue(true);

    await expect(
      useCase.execute({
        chatId: "chat-1",
        senderId: "user-1",
        messageType: "text",
        content: "   ",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should throw ValidationError if media message has no fileUrl", async () => {
    vi.mocked(mockChatRepo.isParticipant).mockResolvedValue(true);

    await expect(
      useCase.execute({
        chatId: "chat-1",
        senderId: "user-1",
        messageType: "image",
        content: "Sent image",
        fileUrl: "",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should successfully sanitize content and trigger sendMessage", async () => {
    vi.mocked(mockChatRepo.isParticipant).mockResolvedValue(true);
    vi.mocked(mockChatRepo.sendMessage).mockImplementation(
      async (chatId, senderId, messageType, content, fileUrl) => ({
        id: "msg-1",
        chatId,
        senderId,
        messageType,
        content,
        fileUrl,
        isReadByRecipient: false,
        createdAt: new Date(),
      })
    );

    const result = await useCase.execute({
      chatId: "chat-1",
      senderId: "user-1",
      messageType: "text",
      content: "<script>alert('hack')</script>Hello safe text",
    });

    expect(result.content).toBe("Hello safe text"); // Text sanitized
    expect(mockChatRepo.sendMessage).toHaveBeenCalledWith(
      "chat-1",
      "user-1",
      "text",
      "Hello safe text",
      null
    );
  });
});
