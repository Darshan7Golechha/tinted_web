import { describe, it, expect, vi, beforeEach } from "vitest";
import { AcceptBulkQuote } from "./AcceptBulkQuote";
import { BulkRequestRepository } from "@/domain/bulk-orders/repositories/bulk-request-repository";
import { ChatRepository } from "@/domain/chat/repositories/chat-repository";
import { ValidationError, ForbiddenError } from "@/domain/shared/errors";

describe("AcceptBulkQuote UseCase", () => {
  let useCase: AcceptBulkQuote;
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

    useCase = new AcceptBulkQuote(mockBulkRepo, mockChatRepo);
  });

  it("should fail if expired quote is accepted", async () => {
    vi.mocked(mockBulkRepo.getQuoteById).mockResolvedValue({
      id: "quote-1",
      bulkRequestId: "req-1",
      version: 1,
      sellerId: "seller-1",
      unitPrice: 1000,
      quantity: 50,
      customizationIncluded: true,
      customizationNotes: null,
      shippingCost: 500,
      subtotal: 50000,
      totalPrice: 50500,
      validUntil: new Date(Date.now() - 100000), // EXPIRED
      status: "sent",
      orderId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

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
      status: "QUOTED",
      chatId: "chat-1",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(
      useCase.execute({
        buyerId: "buyer-1",
        quoteId: "quote-1",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should accept valid quote and transition status to PAYMENT_PENDING", async () => {
    const validUntil = new Date(Date.now() + 864000000);

    vi.mocked(mockBulkRepo.getQuoteById).mockResolvedValue({
      id: "quote-1",
      bulkRequestId: "req-1",
      version: 1,
      sellerId: "seller-1",
      unitPrice: 1000,
      quantity: 50,
      customizationIncluded: true,
      customizationNotes: null,
      shippingCost: 500,
      subtotal: 50000,
      totalPrice: 50500,
      validUntil,
      status: "sent",
      orderId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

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
      status: "QUOTED",
      chatId: "chat-1",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await useCase.execute({
      buyerId: "buyer-1",
      quoteId: "quote-1",
    });

    expect(result.quote.status).toBe("accepted");
    expect(mockBulkRepo.updateQuoteStatus).toHaveBeenCalledWith("quote-1", "accepted");
    expect(mockBulkRepo.updateBulkRequestStatus).toHaveBeenCalledWith("req-1", "PAYMENT_PENDING");
    expect(mockChatRepo.sendMessage).toHaveBeenCalledWith(
      "chat-1",
      "buyer-1",
      "payment_request",
      expect.any(String),
      null
    );
  });
});
