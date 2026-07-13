import { DashboardData, CompetitorBenchmark } from "../entities/analytics";

export interface AnalyticsRepository {
  /**
   * Fetch structured dashboard data for a seller over a given period and subset of sections.
   * @param sellerId The unique ID of the seller
   * @param period The period string ('7d', '30d', '90d', 'all')
   * @param sections Array of section strings to fetch (e.g. ['revenue', 'orders'])
   */
  getDashboardData(
    sellerId: string,
    period: string,
    sections: string[]
  ): Promise<DashboardData>;

  /**
   * Log a new product view.
   * @param productId The product ID being viewed
   * @param buyerId The ID of the buyer (optional, null for guest users)
   */
  logProductView(productId: string, buyerId: string | null): Promise<void>;

  /**
   * Fetch comparison benchmarks for a seller against platform-wide aggregates.
   * @param sellerId The unique ID of the seller
   */
  getCompetitorBenchmark(sellerId: string): Promise<CompetitorBenchmark>;

  /**
   * Save a weekly generated AI insight string for a seller.
   */
  saveWeeklyInsight(sellerId: string, insight: string): Promise<void>;

  /**
   * Get the most recent weekly AI insight for a seller.
   */
  getWeeklyInsight(sellerId: string): Promise<string | null>;

  /**
   * Batch process review sentiment analysis. Updates sentiment column for product/vendor reviews.
   */
  batchUpdateReviewSentiments(): Promise<void>;
}
