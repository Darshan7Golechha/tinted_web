import { describe, it, expect, vi, beforeEach } from "vitest";
import { GetChatHistory } from "./GetChatHistory";
import { ChatRepository } from "@/domain/chat/repositories/chat-repository";
import { ForbiddenError } from "@/domain/shared/errors";

describe("GetChatHistory UseCase", () => {
  let useCase: GetChatHistory;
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
    useCase = new GetChatHistory(mockChatRepo);
  });

  it("should throw ForbiddenError if requestor is not a participant in the chat", async () => {
    vi.mocked(mockChatRepo.isParticipant).mockResolvedValue(false);

    await expect(
      useCase.execute({
        chatId: "chat-1",
        userId: "user-1",
        limit: 10,
      })
    ).rejects.toThrow(ForbiddenError);
  });

  it("should return history list and load context card if context exists", async () => {
    const mockMessages = [
      {
        id: "msg-1",
        chatId: "chat-1",
        senderId: "user-1",
        messageType: "text" as const,
        content: "Hi",
        fileUrl: null,
        isReadByRecipient: true,
        createdAt: new Date(),
      },
    ];

    const mockContext = {
      id: "context-1",
      type: "custom_request" as const,
      title: "Handmade ceramic mug",
      description: "Needs blue glaze",
      category: "Home Decor",
      budgetMin: 500,
      budgetMax: 1000,
      deadline: new Date(),
      createdAt: new Date(),
    };

    vi.mocked(mockChatRepo.isParticipant).mockResolvedValue(true);
    vi.mocked(mockChatRepo.getChatHistory).mockResolvedValue({
      messages: mockMessages,
      hasMore: false,
    });
    vi.mocked(mockChatRepo.getChatById).mockResolvedValue({
      id: "chat-1",
      chatType: "contextual",
      contextId: "context-1",
      lastMessage: "Hi",
      lastMessageAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    vi.mocked(mockChatRepo.resolveChatContext).mockResolvedValue(mockContext);

    const result = await useCase.execute({
      chatId: "chat-1",
      userId: "user-1",
      limit: 10,
    });

    expect(result.messages).toEqual(mockMessages);
    expect(result.context).toEqual(mockContext);
    expect(mockChatRepo.getChatHistory).toHaveBeenCalledWith("chat-1", 10, undefined);
    expect(mockChatRepo.resolveChatContext).toHaveBeenCalledWith("context-1");
  });
});
