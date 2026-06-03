import { describe, it, expect, vi, beforeEach } from "vitest";
import { SubmitCustomRequest } from "./SubmitCustomRequest";
import { CustomRequestRepository } from "@/domain/orders/repositories/custom-request-repository";
import { ValidationError, ForbiddenError } from "@/domain/shared/errors";

describe("SubmitCustomRequest UseCase", () => {
  let useCase: SubmitCustomRequest;
  let mockRequestRepo: CustomRequestRepository;

  beforeEach(() => {
    mockRequestRepo = {
      createCustomRequest: vi.fn(),
      createBulkEnquiry: vi.fn(),
      findVerifiedSellersForCategory: vi.fn(),
      findBulkSellersForCategory: vi.fn(),
      getCustomRequestsForBuyer: vi.fn(),
      getCustomRequestsForSellerCategory: vi.fn(),
      respondToCustomRequest: vi.fn(),
      hasSellerResponded: vi.fn(),
    };
    useCase = new SubmitCustomRequest(mockRequestRepo);
  });

  it("should block sellers from submitting custom requests", async () => {
    await expect(
      useCase.execute({
        buyerId: "seller-1",
        buyerRole: "seller",
        request: {
          title: "Custom Mug",
          category: "Home Decor",
          description: "Details...",
          referenceImages: [],
          budgetMin: 100,
          budgetMax: 500,
        },
      })
    ).rejects.toThrow(ForbiddenError);
  });

  it("should create request and broadcast to verified category sellers", async () => {
    const mockRequest = {
      id: "req-1",
      buyerId: "buyer-1",
      title: "Custom Mug",
      category: "Home Decor",
      description: "Handcrafted ceramics",
      budgetMin: 1000,
      budgetMax: 3000,
      deadline: null,
      referenceImages: [],
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      responseCount: 0,
      respondedSellerIds: [],
      createdAt: new Date(),
    };

    vi.mocked(mockRequestRepo.createCustomRequest).mockResolvedValue(mockRequest);
    vi.mocked(mockRequestRepo.findVerifiedSellersForCategory).mockResolvedValue(["seller-1", "seller-2"]);

    const result = await useCase.execute({
      buyerId: "buyer-1",
      buyerRole: "buyer",
      request: {
        title: "Custom Mug",
        category: "Home Decor",
        description: "Handcrafted ceramics",
        referenceImages: [],
        budgetMin: 1000,
        budgetMax: 3000,
      },
    });

    expect(result.request).toEqual(mockRequest);
    expect(result.broadcastCount).toBe(2);
    expect(mockRequestRepo.createCustomRequest).toHaveBeenCalledWith(
      "buyer-1",
      expect.objectContaining({
        title: "Custom Mug",
        category: "Home Decor",
        description: "Handcrafted ceramics",
        expiresAt: expect.any(Date),
      })
    );
  });

  it("should sanitize title, description, and recursively deep-sanitize metadata fields", async () => {
    const mockRequest = {
      id: "req-2",
      buyerId: "buyer-1",
      title: "Clean Title",
      category: "Home Decor",
      description: "Clean Description",
      budgetMin: 1000,
      budgetMax: 3000,
      deadline: null,
      referenceImages: [],
      expiresAt: new Date(),
      responseCount: 0,
      respondedSellerIds: [],
      requestType: "Wedding Hampers",
      metadata: {
        brideName: "Clean Bride",
        weddingTheme: "Luxury Theme",
        nestedInfo: {
          note: "Clean note",
        }
      },
      createdAt: new Date(),
    };

    vi.mocked(mockRequestRepo.createCustomRequest).mockResolvedValue(mockRequest);
    vi.mocked(mockRequestRepo.findVerifiedSellersForCategory).mockResolvedValue(["seller-1"]);

    await useCase.execute({
      buyerId: "buyer-1",
      buyerRole: "buyer",
      request: {
        title: "<b>Clean Title</b>",
        category: "Home Decor",
        description: "<script>alert('xss')</script>Clean Description",
        referenceImages: [],
        budgetMin: 1000,
        budgetMax: 3000,
        requestType: "Wedding Hampers",
        metadata: {
          brideName: "Bride <i>Clean</i>",
          weddingTheme: "<iframe src='bad'></iframe>Luxury Theme",
          nestedInfo: {
            note: "Clean note<script></script>",
          }
        }
      } as any,
    });

    expect(mockRequestRepo.createCustomRequest).toHaveBeenCalledWith(
      "buyer-1",
      expect.objectContaining({
        title: "Clean Title",
        description: "Clean Description",
        requestType: "Wedding Hampers",
        metadata: {
          brideName: "Bride Clean",
          weddingTheme: "Luxury Theme",
          nestedInfo: {
            note: "Clean note",
          }
        }
      })
    );
  });
});
