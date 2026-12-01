import { describe, it, expect, vi, beforeEach } from "vitest";
import { CreateBulkQuote } from "./CreateBulkQuote";
import { BulkRequestRepository } from "@/domain/bulk-orders/repositories/bulk-request-repository";
import { ChatRepository } from "@/domain/chat/repositories/chat-repository";
import { ValidationError, ForbiddenError } from "@/domain/shared/errors";

describe("CreateBulkQuote UseCase", () => {
  let useCase: CreateBulkQuote;
  let mockBulkRepo: BulkRequestRepository;
  let mockChatRepo: ChatRepository;

  beforeEach(() => {
    mockBulkRepo = {
      createBulkRequest: vi.fn(),
      getBulkRequestById: vi.fn(),
      getBulkRequestsForBuyer: vi.fn(),
      getBulkRequestsForSeller: vi.fn(),
      updateBulkRequestStatus: vi.fn(),
      updateBulkRequestChatId: vi.fn(),
      createBulkQuote: vi.fn(),
      getLatestQuoteForRequest: vi.fn(),
      getQuoteById: vi.fn(),
      updateQuoteStatus: vi.fn(),
      supersedePreviousQuotes: vi.fn(),
    };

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

    useCase = new CreateBulkQuote(mockBulkRepo, mockChatRepo);
  });

  it("should fail if non-assigned seller attempts to create quote", async () => {
    vi.mocked(mockBulkRepo.getBulkRequestById).mockResolvedValue({
      id: "req-1",
      buyerId: "buyer-1",
      sellerId: "seller-1",
      productId: "prod-1",
      quantity: 50,
      requiredDeliveryDate: new Date(),
      customizationDetails: "Custom print",
      targetBudget: null,
      deliveryLocation: "Delhi",
      additionalRequirements: null,
      status: "REQUESTED",
      chatId: "chat-1",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(
      useCase.execute({
        sellerId: "wrong-seller",
        input: {
          bulkRequestId: "11111111-1111-1111-1111-111111111111",
          unitPrice: 1000,
          quantity: 50,
          customizationIncluded: true,
          shippingCost: 500,
          validUntil: new Date(Date.now() + 864000000).toISOString(),
        },
      })
    ).rejects.toThrow(ForbiddenError);
  });

  it("should create quote v1, supersede previous quotes, and set status to QUOTED", async () => {
    vi.mocked(mockBulkRepo.getBulkRequestById).mockResolvedValue({
      id: "11111111-1111-1111-1111-111111111111",
      buyerId: "buyer-1",
      sellerId: "seller-1",
      productId: "prod-1",
      quantity: 50,
      requiredDeliveryDate: new Date(),
      customizationDetails: "Custom print",
      targetBudget: null,
      deliveryLocation: "Delhi",
      additionalRequirements: null,
      status: "REQUESTED",
      chatId: "chat-1",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    vi.mocked(mockBulkRepo.getLatestQuoteForRequest).mockResolvedValue(null);

    const mockQuote = {
      id: "quote-1",
      bulkRequestId: "11111111-1111-1111-1111-111111111111",
      version: 1,
      sellerId: "seller-1",
      unitPrice: 1100,
      quantity: 50,
      customizationIncluded: true,
      customizationNotes: "Included logo engraving",
      shippingCost: 2000,
      subtotal: 55000,
      totalPrice: 57000,
      validUntil: new Date(Date.now() + 864000000),
      status: "sent" as const,
      orderId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    vi.mocked(mockBulkRepo.createBulkQuote).mockResolvedValue(mockQuote);

    const result = await useCase.execute({
      sellerId: "seller-1",
      input: {
        bulkRequestId: "11111111-1111-1111-1111-111111111111",
        unitPrice: 1100,
        quantity: 50,
        customizationIncluded: true,
        customizationNotes: "Included logo engraving",
        shippingCost: 2000,
        validUntil: new Date(Date.now() + 864000000).toISOString(),
      },
    });

    expect(result.version).toBe(1);
    expect(mockBulkRepo.supersedePreviousQuotes).toHaveBeenCalledWith("11111111-1111-1111-1111-111111111111");
    expect(mockBulkRepo.updateBulkRequestStatus).toHaveBeenCalledWith("11111111-1111-1111-1111-111111111111", "QUOTED");
    expect(mockChatRepo.sendMessage).toHaveBeenCalledWith(
      "chat-1",
      "seller-1",
      "quote",
      expect.any(String),
      null
    );
  });
});
