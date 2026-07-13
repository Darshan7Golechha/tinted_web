import { describe, it, expect, vi, beforeEach } from "vitest";
import { SubmitProductReview } from "./SubmitProductReview";
import { ReviewRepository } from "@/domain/reviews/repositories/review-repository";
import { ValidationError, ConflictError, ForbiddenError } from "@/domain/shared/errors";
import { ProductReview } from "@/domain/reviews/entities/review";

describe("SubmitProductReview UseCase", () => {
  let useCase: SubmitProductReview;
  let mockRepo: ReviewRepository;

  const mockReview: ProductReview = {
    id: "review-1",
    productId: "product-1",
    buyerId: "buyer-1",
    orderId: "order-1",
    rating: 5,
    comment: "Excellent product!",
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
    useCase = new SubmitProductReview(mockRepo);
  });

  it("should throw ValidationError for invalid rating (0)", async () => {
    await expect(
      useCase.execute({
        productId: "product-1",
        buyerId: "buyer-1",
        rating: 0,
        comment: "Good product",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should throw ValidationError for invalid rating (6)", async () => {
    await expect(
      useCase.execute({
        productId: "product-1",
        buyerId: "buyer-1",
        rating: 6,
        comment: "Good product",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should throw ValidationError for empty comment", async () => {
    await expect(
      useCase.execute({
        productId: "product-1",
        buyerId: "buyer-1",
        rating: 4,
        comment: "",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should throw ValidationError for comment exceeding 1000 characters", async () => {
    await expect(
      useCase.execute({
        productId: "product-1",
        buyerId: "buyer-1",
        rating: 4,
        comment: "x".repeat(1001),
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should throw ForbiddenError when buyer has no eligible order", async () => {
    vi.mocked(mockRepo.getEligibleOrderForProduct).mockResolvedValue(null);

    await expect(
      useCase.execute({
        productId: "product-1",
        buyerId: "buyer-1",
        rating: 5,
        comment: "Great product",
      })
    ).rejects.toThrow(ForbiddenError);
  });

  it("should throw ConflictError when duplicate review exists", async () => {
    vi.mocked(mockRepo.getEligibleOrderForProduct).mockResolvedValue("order-1");
    vi.mocked(mockRepo.hasExistingProductReview).mockResolvedValue(true);

    await expect(
      useCase.execute({
        productId: "product-1",
        buyerId: "buyer-1",
        rating: 5,
        comment: "Great product",
      })
    ).rejects.toThrow(ConflictError);
  });

  it("should submit review successfully when all checks pass", async () => {
    vi.mocked(mockRepo.getEligibleOrderForProduct).mockResolvedValue("order-1");
    vi.mocked(mockRepo.hasExistingProductReview).mockResolvedValue(false);
    vi.mocked(mockRepo.submitProductReview).mockResolvedValue(mockReview);

    const result = await useCase.execute({
      productId: "product-1",
      buyerId: "buyer-1",
      rating: 5,
      comment: "Excellent product!",
    });

    expect(result).toEqual(mockReview);
    expect(mockRepo.submitProductReview).toHaveBeenCalledWith(
      "product-1",
      "buyer-1",
      "order-1",
      expect.objectContaining({ rating: 5, comment: "Excellent product!" })
    );
  });

  it("should pass images to the repository when provided", async () => {
    vi.mocked(mockRepo.getEligibleOrderForProduct).mockResolvedValue("order-1");
    vi.mocked(mockRepo.hasExistingProductReview).mockResolvedValue(false);
    vi.mocked(mockRepo.submitProductReview).mockResolvedValue(mockReview);

    await useCase.execute({
      productId: "product-1",
      buyerId: "buyer-1",
      rating: 4,
      comment: "Good product",
      images: ["https://example.com/img1.jpg"],
    });

    expect(mockRepo.submitProductReview).toHaveBeenCalledWith(
      "product-1",
      "buyer-1",
      "order-1",
      expect.objectContaining({
        images: ["https://example.com/img1.jpg"],
      })
    );
  });
});
