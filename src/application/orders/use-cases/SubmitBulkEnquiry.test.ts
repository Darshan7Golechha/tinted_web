import { describe, it, expect, vi, beforeEach } from "vitest";
import { SubmitBulkEnquiry } from "./SubmitBulkEnquiry";
import { CustomRequestRepository } from "@/domain/orders/repositories/custom-request-repository";
import { ValidationError, ForbiddenError } from "@/domain/shared/errors";

describe("SubmitBulkEnquiry UseCase", () => {
  let useCase: SubmitBulkEnquiry;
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
    useCase = new SubmitBulkEnquiry(mockRequestRepo);
  });

  it("should block sellers from submitting bulk enquiries", async () => {
    await expect(
      useCase.execute({
        buyerId: "seller-1",
        buyerRole: "seller",
        enquiry: {
          category: "Home Decor",
          quantity: 50,
          budgetPerUnit: 200,
        },
      })
    ).rejects.toThrow(ForbiddenError);
  });

  it("should create bulk enquiry and broadcast to bulk-ready verified sellers", async () => {
    const mockEnquiry = {
      id: "enq-1",
      buyerId: "buyer-1",
      productId: null,
      category: "Home Decor",
      quantity: 50,
      budgetPerUnit: 200,
      deadline: null,
      brandingRequirements: null,
      notes: null,
      createdAt: new Date(),
    };

    vi.mocked(mockRequestRepo.createBulkEnquiry).mockResolvedValue(mockEnquiry);
    vi.mocked(mockRequestRepo.findBulkSellersForCategory).mockResolvedValue(["seller-1"]);

    const result = await useCase.execute({
      buyerId: "buyer-1",
      buyerRole: "buyer",
      enquiry: {
        category: "Home Decor",
        quantity: 50,
        budgetPerUnit: 200,
      },
    });

    expect(result.enquiry).toEqual(mockEnquiry);
    expect(result.broadcastCount).toBe(1);
    expect(mockRequestRepo.createBulkEnquiry).toHaveBeenCalledWith("buyer-1", {
      productId: null,
      category: "Home Decor",
      quantity: 50,
      budgetPerUnit: 200,
      deadline: null,
      brandingRequirements: null,
      notes: null,
    });
  });
});
