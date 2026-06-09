import {
  ProductReview,
  VendorReview,
  ReviewStats,
  SubmitReviewInput,
} from "../entities/review";

export interface ReviewFilterOptions {
  rating?: number;
  limit?: number;
  cursor?: string;
}

export interface PaginatedReviews<T> {
  reviews: T[];
  stats: ReviewStats;
  nextCursor: string | null;
  hasMore: boolean;
}

export interface ReviewRepository {
  /** Submit a product review (one per buyer+product+order). */
  submitProductReview(
    productId: string,
    buyerId: string,
    orderId: string,
    input: SubmitReviewInput
  ): Promise<ProductReview>;

  /** Submit a vendor review (one per buyer+seller+order). */
  submitVendorReview(
    sellerId: string,
    buyerId: string,
    orderId: string,
    input: SubmitReviewInput
  ): Promise<VendorReview>;

  /** Get paginated product reviews with stats. */
  getProductReviews(
    productId: string,
    options?: ReviewFilterOptions
  ): Promise<PaginatedReviews<ProductReview>>;

  /** Get paginated vendor reviews with stats. */
  getVendorReviews(
    sellerId: string,
    options?: ReviewFilterOptions
  ): Promise<PaginatedReviews<VendorReview>>;

  /**
   * Check if a buyer is eligible to review a product.
   * Requires a delivered/completed order within 60 days.
   * Returns the eligible order_id if found, null otherwise.
   */
  getEligibleOrderForProduct(
    productId: string,
    buyerId: string
  ): Promise<string | null>;

  /**
   * Check if a buyer is eligible to review a vendor.
   * Requires a delivered/completed order within 60 days.
   * Returns the eligible order_id if found, null otherwise.
   */
  getEligibleOrderForVendor(
    sellerId: string,
    buyerId: string
  ): Promise<string | null>;

  /** Check if a review already exists for this buyer+product+order. */
  hasExistingProductReview(
    productId: string,
    buyerId: string,
    orderId: string
  ): Promise<boolean>;

  /** Check if a review already exists for this buyer+seller+order. */
  hasExistingVendorReview(
    sellerId: string,
    buyerId: string,
    orderId: string
  ): Promise<boolean>;

  /** Add seller reply to a review (product or vendor review). */
  addSellerReply(reviewId: string, sellerId: string, reply: string): Promise<void>;

  /** Update seller reply to a review within the 7-day window. */
  updateSellerReply(reviewId: string, sellerId: string, reply: string): Promise<void>;

  /** Get review reply details (for ownership and edit-window verification). */
  getReviewReplyDetails(reviewId: string): Promise<{
    sellerId: string;
    type: "product" | "vendor";
    sellerReply: string | null;
    sellerRepliedAt: Date | null;
  } | null>;
}
