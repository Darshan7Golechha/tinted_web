import { describe, it, expect, vi, beforeEach } from "vitest";
import { SubmitBulkRequest } from "./SubmitBulkRequest";
import { BulkRequestRepository } from "@/domain/bulk-orders/repositories/bulk-request-repository";
import { ChatRepository } from "@/domain/chat/repositories/chat-repository";
import { ValidationError, ForbiddenError } from "@/domain/shared/errors";

describe("SubmitBulkRequest UseCase", () => {
  let useCase: SubmitBulkRequest;
  let mockBulkRepo: BulkRequestRepository;
  let mockChatRepo: ChatRepository;
  let mockSupabase: any;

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

    mockSupabase = {
      from: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn(),
    };

    useCase = new SubmitBulkRequest(mockBulkRepo, mockChatRepo, mockSupabase);
  });

  it("should fail if product does not accept bulk orders", async () => {
    mockSupabase.maybeSingle.mockResolvedValue({
      data: {
        id: "prod-1",
        title: "Handmade Vase",
        price: 500,
        seller_id: "seller-1",
        accepts_bulk_orders: false,
        min_bulk_quantity: 10,
      },
      error: null,
    });

    await expect(
      useCase.execute({
        buyerId: "buyer-1",
        input: {
          productId: "11111111-1111-1111-1111-111111111111",
          quantity: 20,
          requiredDeliveryDate: new Date(Date.now() + 864000000).toISOString(),
          customizationDetails: "Engraved logo",
          deliveryLocation: "Mumbai",
        },
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should fail if requested quantity is less than min_bulk_quantity", async () => {
    mockSupabase.maybeSingle.mockResolvedValue({
      data: {
        id: "prod-1",
        title: "Handmade Vase",
        price: 500,
        seller_id: "seller-1",
        accepts_bulk_orders: true,
        min_bulk_quantity: 25,
      },
      error: null,
    });

    await expect(
      useCase.execute({
        buyerId: "buyer-1",
        input: {
          productId: "11111111-1111-1111-1111-111111111111",
          quantity: 10,
          requiredDeliveryDate: new Date(Date.now() + 864000000).toISOString(),
          customizationDetails: "Engraved logo",
          deliveryLocation: "Mumbai",
        },
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should block seller from submitting a bulk request for their own product", async () => {
    mockSupabase.maybeSingle.mockResolvedValue({
      data: {
        id: "prod-1",
        title: "Handmade Vase",
        price: 500,
        seller_id: "seller-1",
        accepts_bulk_orders: true,
        min_bulk_quantity: 10,
      },
      error: null,
    });

    await expect(
      useCase.execute({
        buyerId: "seller-1",
        input: {
          productId: "11111111-1111-1111-1111-111111111111",
          quantity: 20,
          requiredDeliveryDate: new Date(Date.now() + 864000000).toISOString(),
          customizationDetails: "Engraved logo",
          deliveryLocation: "Mumbai",
        },
      })
    ).rejects.toThrow(ForbiddenError);
  });

  it("should successfully create bulk request and post bulk_request message in chat", async () => {
    mockSupabase.maybeSingle.mockResolvedValue({
      data: {
        id: "11111111-1111-1111-1111-111111111111",
        title: "Handmade Vase",
        price: 500,
        thumbnail_url: "https://example.com/thumb.jpg",
        seller_id: "seller-1",
        accepts_bulk_orders: true,
        min_bulk_quantity: 10,
      },
      error: null,
    });

    vi.mocked(mockChatRepo.createChat).mockResolvedValue({
      id: "chat-1",
      chatType: "contextual",
      contextId: "req-1",
      lastMessage: null,
      lastMessageAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const mockCreatedRequest = {
      id: "req-1",
      buyerId: "buyer-1",
      sellerId: "seller-1",
      productId: "11111111-1111-1111-1111-111111111111",
      quantity: 50,
      requiredDeliveryDate: new Date(),
      customizationDetails: "Engraved logo",
      targetBudget: 25000,
      deliveryLocation: "Mumbai",
      additionalRequirements: null,
      status: "REQUESTED" as const,
      chatId: "chat-1",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    vi.mocked(mockBulkRepo.createBulkRequest).mockResolvedValue(mockCreatedRequest);

    const result = await useCase.execute({
      buyerId: "buyer-1",
      input: {
        productId: "11111111-1111-1111-1111-111111111111",
        quantity: 50,
        requiredDeliveryDate: new Date(Date.now() + 864000000).toISOString(),
        customizationDetails: "Engraved logo",
        targetBudget: 25000,
        deliveryLocation: "Mumbai",
      },
    });

    expect(result.bulkRequest).toEqual(mockCreatedRequest);
    expect(result.chatId).toBe("chat-1");
    expect(mockChatRepo.sendMessage).toHaveBeenCalledWith(
      "chat-1",
      "buyer-1",
      "bulk_request",
      expect.any(String),
      null
    );
  });
});
