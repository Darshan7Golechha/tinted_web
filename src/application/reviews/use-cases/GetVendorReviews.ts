import { ReviewRepository, PaginatedReviews } from "@/domain/reviews/repositories/review-repository";
import { VendorReview } from "@/domain/reviews/entities/review";

export interface GetVendorReviewsInput {
  sellerId: string;
  rating?: number;
  limit?: number;
  cursor?: string;
}

/**
 * Retrieve vendor reviews with cursor-based pagination and rating stats.
 * Public — no authentication required.
 */
export class GetVendorReviews {
  constructor(private readonly reviewRepository: ReviewRepository) {}

  async execute(input: GetVendorReviewsInput): Promise<PaginatedReviews<VendorReview>> {
    return this.reviewRepository.getVendorReviews(input.sellerId, {
      rating: input.rating,
      limit: input.limit,
      cursor: input.cursor,
    });
  }
}
