import { describe, it, expect, vi, beforeEach } from "vitest";
import { StartChat } from "./StartChat";
import { ChatRepository } from "@/domain/chat/repositories/chat-repository";
import { ValidationError } from "@/domain/shared/errors";

describe("StartChat UseCase", () => {
  let useCase: StartChat;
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
    useCase = new StartChat(mockChatRepo);
  });

  it("should block starting a chat with oneself", async () => {
    const userUuid = "e616c39f-e3c3-4d43-85f0-61a7a01d51a6";
    await expect(
      useCase.execute({
        chatType: "direct",
        participantIds: [userUuid, userUuid],
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should successfully generate a deterministic chat ID and create a new chat", async () => {
    const userA = "11111111-1111-1111-1111-111111111111";
    const userB = "22222222-2222-2222-2222-222222222222";

    vi.mocked(mockChatRepo.getChatById).mockResolvedValue(null);
    vi.mocked(mockChatRepo.createChat).mockImplementation(
      async (id, chatType, contextId, participantIds) => ({
        id,
        chatType,
        contextId,
        lastMessage: null,
        lastMessageAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      })
    );

    const result = await useCase.execute({
      chatType: "direct",
      participantIds: [userB, userA], // Out of order, should be sorted internally
    });

    expect(result.isNew).toBe(true);
    expect(result.chat.id).toBeDefined();
    expect(mockChatRepo.createChat).toHaveBeenCalledWith(
      result.chat.id,
      "direct",
      null,
      [userA, userB] // Verified sorting
    );
  });

  it("should return the existing chat if ID matches and avoid re-creation", async () => {
    const userA = "11111111-1111-1111-1111-111111111111";
    const userB = "22222222-2222-2222-2222-222222222222";
    const existing = {
      id: "some-deterministic-id",
      chatType: "direct" as const,
      contextId: null,
      lastMessage: "Hello",
      lastMessageAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    vi.mocked(mockChatRepo.getChatById).mockResolvedValue(existing);

    const result = await useCase.execute({
      chatType: "direct",
      participantIds: [userA, userB],
    });

    expect(result.isNew).toBe(false);
    expect(result.chat).toEqual(existing);
    expect(mockChatRepo.createChat).not.toHaveBeenCalled();
  });
});
