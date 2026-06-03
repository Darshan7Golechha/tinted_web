import { describe, it, expect, vi, beforeEach } from "vitest";
import { RespondToCustomRequest } from "./RespondToCustomRequest";
import { CustomRequestRepository } from "@/domain/orders/repositories/custom-request-repository";
import { ValidationError, ForbiddenError } from "@/domain/shared/errors";

describe("RespondToCustomRequest UseCase", () => {
  let useCase: RespondToCustomRequest;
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
    useCase = new RespondToCustomRequest(mockRequestRepo);
  });

  it("should block unverified sellers from responding", async () => {
    await expect(
      useCase.execute({
        requestId: "req-1",
        sellerId: "seller-1",
        isSellerVerified: false,
      })
    ).rejects.toThrow(ForbiddenError);
  });

  it("should block duplicate responses from same seller", async () => {
    vi.mocked(mockRequestRepo.hasSellerResponded).mockResolvedValue(true);

    await expect(
      useCase.execute({
        requestId: "req-1",
        sellerId: "seller-1",
        isSellerVerified: true,
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should successfully call repository respond method", async () => {
    vi.mocked(mockRequestRepo.hasSellerResponded).mockResolvedValue(false);
    vi.mocked(mockRequestRepo.respondToCustomRequest).mockResolvedValue(undefined);

    await useCase.execute({
      requestId: "req-1",
      sellerId: "seller-1",
      isSellerVerified: true,
    });

    expect(mockRequestRepo.respondToCustomRequest).toHaveBeenCalledWith("req-1", "seller-1");
  });
});
