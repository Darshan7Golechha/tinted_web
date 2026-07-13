import { describe, it, expect, vi, beforeEach } from "vitest";
import { ReplyToReview } from "./ReplyToReview";
import { ReviewRepository } from "@/domain/reviews/repositories/review-repository";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";

describe("ReplyToReview UseCase", () => {
  let useCase: ReplyToReview;
  let mockRepo: ReviewRepository;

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
    useCase = new ReplyToReview(mockRepo);
  });

  it("should throw ValidationError when reply is empty", async () => {
    await expect(
      useCase.execute({
        reviewId: "review-1",
        sellerId: "seller-1",
        reply: "",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should throw ValidationError when reply exceeds 1000 characters", async () => {
    await expect(
      useCase.execute({
        reviewId: "review-1",
        sellerId: "seller-1",
        reply: "x".repeat(1001),
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should throw NotFoundError if review does not exist", async () => {
    vi.mocked(mockRepo.getReviewReplyDetails).mockResolvedValue(null);

    await expect(
      useCase.execute({
        reviewId: "review-1",
        sellerId: "seller-1",
        reply: "Thanks for the feedback!",
      })
    ).rejects.toThrow(NotFoundError);
  });

  it("should throw ForbiddenError if the seller is not the owner of the product/store", async () => {
    vi.mocked(mockRepo.getReviewReplyDetails).mockResolvedValue({
      sellerId: "seller-2", // different seller
      type: "product",
      sellerReply: null,
      sellerRepliedAt: null,
    });

    await expect(
      useCase.execute({
        reviewId: "review-1",
        sellerId: "seller-1",
        reply: "Thanks for the feedback!",
      })
    ).rejects.toThrow(ForbiddenError);
  });

  it("should call addSellerReply if no reply exists", async () => {
    vi.mocked(mockRepo.getReviewReplyDetails).mockResolvedValue({
      sellerId: "seller-1",
      type: "product",
      sellerReply: null,
      sellerRepliedAt: null,
    });

    await useCase.execute({
      reviewId: "review-1",
      sellerId: "seller-1",
      reply: "Thanks for buying!",
    });

    expect(mockRepo.addSellerReply).toHaveBeenCalledWith("review-1", "seller-1", "Thanks for buying!");
    expect(mockRepo.updateSellerReply).not.toHaveBeenCalled();
  });

  it("should call updateSellerReply if reply exists and within 7-day window", async () => {
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    vi.mocked(mockRepo.getReviewReplyDetails).mockResolvedValue({
      sellerId: "seller-1",
      type: "product",
      sellerReply: "Old reply",
      sellerRepliedAt: threeDaysAgo,
    });

    await useCase.execute({
      reviewId: "review-1",
      sellerId: "seller-1",
      reply: "Updated reply!",
    });

    expect(mockRepo.updateSellerReply).toHaveBeenCalledWith("review-1", "seller-1", "Updated reply!");
    expect(mockRepo.addSellerReply).not.toHaveBeenCalled();
  });

  it("should throw ValidationError if reply exists but edit window (7 days) has expired", async () => {
    const eightDaysAgo = new Date();
    eightDaysAgo.setDate(eightDaysAgo.getDate() - 8);

    vi.mocked(mockRepo.getReviewReplyDetails).mockResolvedValue({
      sellerId: "seller-1",
      type: "product",
      sellerReply: "Old reply",
      sellerRepliedAt: eightDaysAgo,
    });

    await expect(
      useCase.execute({
        reviewId: "review-1",
        sellerId: "seller-1",
        reply: "Updated reply!",
      })
    ).rejects.toThrow(ValidationError);

    expect(mockRepo.updateSellerReply).not.toHaveBeenCalled();
    expect(mockRepo.addSellerReply).not.toHaveBeenCalled();
  });
});
