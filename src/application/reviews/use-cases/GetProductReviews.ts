import { ReviewRepository, PaginatedReviews } from "@/domain/reviews/repositories/review-repository";
import { ProductReview } from "@/domain/reviews/entities/review";

export interface GetProductReviewsInput {
  productId: string;
  rating?: number;
  limit?: number;
  cursor?: string;
}

/**
 * Retrieve product reviews with cursor-based pagination and rating stats.
 * Public — no authentication required.
 */
export class GetProductReviews {
  constructor(private readonly reviewRepository: ReviewRepository) {}

  async execute(input: GetProductReviewsInput): Promise<PaginatedReviews<ProductReview>> {
    return this.reviewRepository.getProductReviews(input.productId, {
      rating: input.rating,
      limit: input.limit,
      cursor: input.cursor,
    });
  }
}
