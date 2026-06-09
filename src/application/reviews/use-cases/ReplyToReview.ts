import { ReviewRepository } from "@/domain/reviews/repositories/review-repository";
import { SellerReplyInputSchema } from "@/domain/reviews/entities/review";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";

export interface ReplyToReviewInput {
  reviewId: string;
  sellerId: string;
  reply: string;
}

/**
 * Submit or update a seller reply to a review.
 * Business rules:
 * - Reply text must be validated (min 1, max 1000 characters).
 * - Seller must own the product/store being reviewed.
 * - If no reply exists, create a new one.
 * - If a reply exists, it can be updated within a 7-day window.
 * - If the 7-day window has expired, throw ValidationError.
 */
export class ReplyToReview {
  constructor(private readonly reviewRepository: ReviewRepository) {}

  async execute(input: ReplyToReviewInput): Promise<void> {
    // 1. Validate input text via SellerReplyInputSchema
    const parsed = SellerReplyInputSchema.safeParse({
      reply: input.reply,
    });

    if (!parsed.success) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path.join(".");
        fieldErrors[field] = fieldErrors[field] || [];
        fieldErrors[field].push(issue.message);
      }
      throw new ValidationError("Invalid reply data.", fieldErrors);
    }

    // 2. Fetch review details & verify ownership
    const details = await this.reviewRepository.getReviewReplyDetails(input.reviewId);
    if (!details) {
      throw new NotFoundError("Review not found.");
    }

    if (details.sellerId !== input.sellerId) {
      throw new ForbiddenError("You are not authorized to reply to this review.");
    }

    // 3. Submit or edit reply depending on existence
    if (details.sellerReply === null) {
      // First reply
      await this.reviewRepository.addSellerReply(
        input.reviewId,
        input.sellerId,
        parsed.data.reply
      );
    } else {
      // Update reply within 7-day edit window
      if (!details.sellerRepliedAt) {
        throw new ValidationError("Reply metadata is corrupted: missing creation timestamp.");
      }

      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      if (details.sellerRepliedAt < sevenDaysAgo) {
        throw new ValidationError("Reply edit window has expired.");
      }

      await this.reviewRepository.updateSellerReply(
        input.reviewId,
        input.sellerId,
        parsed.data.reply
      );
    }
  }
}
