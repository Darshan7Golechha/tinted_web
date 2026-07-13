import { describe, it, expect, vi, beforeEach } from "vitest";
import { GetDashboardAnalytics } from "./GetDashboardAnalytics";
import { AnalyticsRepository } from "@/domain/analytics/repositories/analytics-repository";
import { DashboardData } from "@/domain/analytics/entities/analytics";

// Mock @upstash/redis
const mockRedisGet = vi.fn();
const mockRedisSet = vi.fn();

vi.mock("@upstash/redis", () => {
  return {
    Redis: vi.fn().mockImplementation(() => {
      return {
        get: mockRedisGet,
        set: mockRedisSet
      };
    })
  };
});

describe("GetDashboardAnalytics UseCase", () => {
  let useCase: GetDashboardAnalytics;
  let mockRepo: AnalyticsRepository;

  const mockData: DashboardData = {
    key_metrics: {
      totalRevenue: 1000,
      totalOrders: 10,
      aov: 100,
      avgRating: 4.5,
      revenueGrowthPercentage: 10
    },
    sections: {
      revenue: {
        totalRevenue: 1000,
        growthPercentage: 10,
        revenueByCategory: [],
        revenueByProduct: [],
        revenueByPriceRange: [],
        dailySeries: []
      }
    },
    insight: "Sales are strong!"
  };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.UPSTASH_REDIS_REST_URL = "https://mock-redis.upstash.io";
    process.env.UPSTASH_REDIS_REST_TOKEN = "mock-token-must-be-long-enough-otherwise-ignored";

    mockRepo = {
      getDashboardData: vi.fn().mockResolvedValue(mockData),
      logProductView: vi.fn(),
      getCompetitorBenchmark: vi.fn(),
      saveWeeklyInsight: vi.fn(),
      getWeeklyInsight: vi.fn(),
      batchUpdateReviewSentiments: vi.fn()
    };
  });

  it("should fetch data from repository and set cache on cache miss", async () => {
    useCase = new GetDashboardAnalytics(mockRepo);
    mockRedisGet.mockResolvedValue(null);

    const result = await useCase.execute("seller-1", "30d", ["revenue"]);

    expect(result).toEqual(mockData);
    expect(mockRepo.getDashboardData).toHaveBeenCalledWith("seller-1", "30d", ["revenue"]);
    expect(mockRedisGet).toHaveBeenCalled();
    expect(mockRedisSet).toHaveBeenCalledWith(
      "tinted:analytics:seller-1:30d:revenue",
      mockData,
      { ex: 900 }
    );
  });

  it("should return cached data on cache hit without calling repository", async () => {
    useCase = new GetDashboardAnalytics(mockRepo);
    mockRedisGet.mockResolvedValue(mockData);

    const result = await useCase.execute("seller-1", "30d", ["revenue"]);

    expect(result).toEqual(mockData);
    expect(mockRepo.getDashboardData).not.toHaveBeenCalled();
    expect(mockRedisGet).toHaveBeenCalled();
    expect(mockRedisSet).not.toHaveBeenCalled();
  });

  it("should fail open and call repository if Redis get throws an error", async () => {
    useCase = new GetDashboardAnalytics(mockRepo);
    mockRedisGet.mockRejectedValue(new Error("Redis offline"));

    const result = await useCase.execute("seller-1", "30d", ["revenue"]);

    expect(result).toEqual(mockData);
    expect(mockRepo.getDashboardData).toHaveBeenCalled();
    expect(mockRedisGet).toHaveBeenCalled();
  });
});
