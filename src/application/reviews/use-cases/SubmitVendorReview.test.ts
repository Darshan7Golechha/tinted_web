import { describe, it, expect, vi, beforeEach } from "vitest";
import { SubmitVendorReview } from "./SubmitVendorReview";
import { ReviewRepository } from "@/domain/reviews/repositories/review-repository";
import { ValidationError, ConflictError, ForbiddenError } from "@/domain/shared/errors";
import { VendorReview } from "@/domain/reviews/entities/review";

describe("SubmitVendorReview UseCase", () => {
  let useCase: SubmitVendorReview;
  let mockRepo: ReviewRepository;

  const mockReview: VendorReview = {
    id: "vreview-1",
    sellerId: "seller-1",
    buyerId: "buyer-1",
    orderId: "order-1",
    rating: 4,
    comment: "Great seller experience!",
    images: [],
    moderationStatus: "approved",
    sentiment: null,
    isRemoved: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    sellerReply: null,
    sellerRepliedAt: null,
    sellerReplyUpdatedAt: null,
    buyerName: "Test Buyer",
    buyerAvatarUrl: null,
  };

  beforeEach(() => {
    mockRepo = {
      submitProductReview: vi.fn(),
      submitVendorReview: vi.fn(),
      getProductReviews: vi.fn(),
      getVendorReviews: vi.fn(),
      getEligibleOrderForProduct: vi.fn(),
      getEligibleOrderForVendor: vi.fn(),
      hasExistingProductReview: vi.fn(),
      hasExistingVendorReview: vi.fn(),
      addSellerReply: vi.fn(),
      updateSellerReply: vi.fn(),
      getReviewReplyDetails: vi.fn(),
    };
    useCase = new SubmitVendorReview(mockRepo);
  });

  it("should throw ValidationError for invalid rating", async () => {
    await expect(
      useCase.execute({
        sellerId: "seller-1",
        buyerId: "buyer-1",
        rating: 0,
        comment: "Good seller",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should throw ValidationError for empty comment", async () => {
    await expect(
      useCase.execute({
        sellerId: "seller-1",
        buyerId: "buyer-1",
        rating: 4,
        comment: "  ",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should throw ForbiddenError when buyer has no eligible order", async () => {
    vi.mocked(mockRepo.getEligibleOrderForVendor).mockResolvedValue(null);

    await expect(
      useCase.execute({
        sellerId: "seller-1",
        buyerId: "buyer-1",
        rating: 5,
        comment: "Great seller",
      })
    ).rejects.toThrow(ForbiddenError);
  });

  it("should throw ConflictError for duplicate review", async () => {
    vi.mocked(mockRepo.getEligibleOrderForVendor).mockResolvedValue("order-1");
    vi.mocked(mockRepo.hasExistingVendorReview).mockResolvedValue(true);

    await expect(
      useCase.execute({
        sellerId: "seller-1",
        buyerId: "buyer-1",
        rating: 5,
        comment: "Great seller",
      })
    ).rejects.toThrow(ConflictError);
  });

  it("should submit vendor review successfully", async () => {
    vi.mocked(mockRepo.getEligibleOrderForVendor).mockResolvedValue("order-1");
    vi.mocked(mockRepo.hasExistingVendorReview).mockResolvedValue(false);
    vi.mocked(mockRepo.submitVendorReview).mockResolvedValue(mockReview);

    const result = await useCase.execute({
      sellerId: "seller-1",
      buyerId: "buyer-1",
      rating: 4,
      comment: "Great seller experience!",
    });

    expect(result).toEqual(mockReview);
    expect(mockRepo.submitVendorReview).toHaveBeenCalledWith(
      "seller-1",
      "buyer-1",
      "order-1",
      expect.objectContaining({ rating: 4, comment: "Great seller experience!" })
    );
  });
});
