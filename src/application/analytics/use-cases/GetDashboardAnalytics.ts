import { Redis } from "@upstash/redis";
import { AnalyticsRepository } from "@/domain/analytics/repositories/analytics-repository";
import { DashboardData } from "@/domain/analytics/entities/analytics";

export class GetDashboardAnalytics {
  private redis: Redis | null = null;

  constructor(private readonly analyticsRepository: AnalyticsRepository) {
    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;
    if (url && token && token.length > 20) {
      try {
        this.redis = new Redis({ url, token });
      } catch (e) {
        console.warn("[GetDashboardAnalytics] Redis initialization failed:", e);
      }
    }
  }

  async execute(
    sellerId: string,
    period: string,
    sections: string[]
  ): Promise<DashboardData> {
    const sortedSections = [...sections].sort().join(",");
    const cacheKey = `tinted:analytics:${sellerId}:${period}:${sortedSections}`;

    if (this.redis) {
      try {
        const cached = await this.redis.get<DashboardData>(cacheKey);
        if (cached) {
          return cached;
        }
      } catch (e) {
        console.warn("[GetDashboardAnalytics] Redis read failed (failing open):", e);
      }
    }

    const data = await this.analyticsRepository.getDashboardData(
      sellerId,
      period,
      sections
    );

    if (this.redis) {
      try {
        // Cache for 15 minutes (900 seconds)
        await this.redis.set(cacheKey, data, { ex: 900 });
      } catch (e) {
        console.warn("[GetDashboardAnalytics] Redis write failed (failing open):", e);
      }
    }

    return data;
  }
}
