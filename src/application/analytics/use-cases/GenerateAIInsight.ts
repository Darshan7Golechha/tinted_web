import { AnalyticsRepository } from "@/domain/analytics/repositories/analytics-repository";

export class GenerateAIInsight {
  constructor(private readonly analyticsRepository: AnalyticsRepository) {}

  async execute(sellerId: string): Promise<string> {
    try {
      // 1. Gather stats for the past 30 days
      const data = await this.analyticsRepository.getDashboardData(
        sellerId,
        "30d",
        ["revenue", "orders", "products"]
      );

      const totalRevenue = data.key_metrics.totalRevenue;
      const avgRating = data.key_metrics.avgRating;
      const aov = data.key_metrics.aov;
      const lowConversion = data.sections.products?.lowConversion || [];
      const bestSellers = data.sections.products?.bestSelling || [];

      let insight = "";

      if (avgRating > 0 && avgRating < 4.5) {
        insight = `Your average store rating is ${avgRating.toFixed(1)}. Consider responding to recent customer reviews and addressing negative feedback to build buyer trust.`;
      } else if (lowConversion.length > 0) {
        const topLow = lowConversion[0];
        insight = `Your product "${topLow.title}" has views but low sales (${(topLow.conversionRate * 100).toFixed(0)}% conversion). Try refining its description, adding more high-quality images, or adjusting the price.`;
      } else if (aov > 0 && aov < 500) {
        insight = `Your average order value is ₹${aov.toFixed(0)}. Try offering product bundles or bulk pricing discounts to encourage customers to spend more per transaction.`;
      } else if (bestSellers.length > 0) {
        const topSeller = bestSellers[0];
        insight = `"${topSeller.title}" is your best-selling product this month. Consider checking stock levels and listing similar items to capitalize on this demand.`;
      } else {
        insight = `Your store has generated ₹${totalRevenue.toFixed(0)} in revenue this month. Keep adding new listings and ensuring your stock details are fully up to date.`;
      }

      // 2. Save generated insight to database
      await this.analyticsRepository.saveWeeklyInsight(sellerId, insight);
      return insight;
    } catch (error) {
      console.error(`[GenerateAIInsight] Failed to generate insight for seller ${sellerId}:`, error);
      const fallback = "Store insights are healthy. Keep listing high-quality items and maintaining excellent customer service.";
      try {
        await this.analyticsRepository.saveWeeklyInsight(sellerId, fallback);
      } catch (dbError) {
        console.error("[GenerateAIInsight] Failed to save fallback insight:", dbError);
      }
      return fallback;
    }
  }
}
