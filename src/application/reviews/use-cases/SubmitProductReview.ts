import { ReviewRepository } from "@/domain/reviews/repositories/review-repository";
import { ProductReview, SubmitReviewSchema } from "@/domain/reviews/entities/review";
import { ValidationError, ConflictError, ForbiddenError } from "@/domain/shared/errors";

export interface SubmitProductReviewInput {
  productId: string;
  buyerId: string;
  rating: number;
  comment: string;
  images?: string[];
}

/**
 * Submit a product review.
 * Business rules:
 * - Buyer must have a delivered/completed order containing this product within 60 days.
 * - One review per buyer+product+order combination.
 * - Rating 1-5, comment 1-1000 chars.
 */
export class SubmitProductReview {
  constructor(private readonly reviewRepository: ReviewRepository) {}

  async execute(input: SubmitProductReviewInput): Promise<ProductReview> {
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
    const eligibleOrderId = await this.reviewRepository.getEligibleOrderForProduct(
      input.productId,
      input.buyerId
    );

    if (!eligibleOrderId) {
      throw new ForbiddenError(
        "You can only review products from orders that have been delivered within the last 60 days."
      );
    }

    // 3. Check for duplicate review
    const exists = await this.reviewRepository.hasExistingProductReview(
      input.productId,
      input.buyerId,
      eligibleOrderId
    );

    if (exists) {
      throw new ConflictError("You have already reviewed this product for this order.");
    }

    // 4. Submit review (auto-approved for MVP)
    return this.reviewRepository.submitProductReview(
      input.productId,
      input.buyerId,
      eligibleOrderId,
      parsed.data
    );
  }
}
