import { ReviewRepository } from "@/domain/reviews/repositories/review-repository";
import { VendorReview, SubmitReviewSchema } from "@/domain/reviews/entities/review";
import { ValidationError, ConflictError, ForbiddenError } from "@/domain/shared/errors";

export interface SubmitVendorReviewInput {
  sellerId: string;
  buyerId: string;
  rating: number;
  comment: string;
  images?: string[];
}

/**
 * Submit a vendor review.
 * Business rules:
 * - Buyer must have a delivered/completed order from this seller within 60 days.
 * - One review per buyer+seller+order combination.
 * - Rating 1-5, comment 1-1000 chars.
 */
export class SubmitVendorReview {
  constructor(private readonly reviewRepository: ReviewRepository) {}

  async execute(input: SubmitVendorReviewInput): Promise<VendorReview> {
    // 1. Validate input with Zod
    const parsed = SubmitReviewSchema.safeParse({
      rating: input.rating,
      comment: input.comment,
      images: input.images || [],
    });

    if (!parsed.success) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path.join(".");
        fieldErrors[field] = fieldErrors[field] || [];
        fieldErrors[field].push(issue.message);
      }
      throw new ValidationError("Invalid review data.", fieldErrors);
    }

    // 2. Check eligibility — must have a qualifying order
    const eligibleOrderId = await this.reviewRepository.getEligibleOrderForVendor(
      input.sellerId,
      input.buyerId
    );

    if (!eligibleOrderId) {
      throw new ForbiddenError(
        "You can only review sellers from orders that have been delivered within the last 60 days."
      );
    }

    // 3. Check for duplicate review
    const exists = await this.reviewRepository.hasExistingVendorReview(
      input.sellerId,
      input.buyerId,
      eligibleOrderId
    );

    if (exists) {
      throw new ConflictError("You have already reviewed this seller for this order.");
    }

    // 4. Submit review (auto-approved for MVP)
    return this.reviewRepository.submitVendorReview(
      input.sellerId,
      input.buyerId,
      eligibleOrderId,
      parsed.data
    );
  }
}
