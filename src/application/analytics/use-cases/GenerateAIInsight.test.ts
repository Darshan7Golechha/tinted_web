import { describe, it, expect, vi, beforeEach } from "vitest";
import { GenerateAIInsight } from "./GenerateAIInsight";
import { AnalyticsRepository } from "@/domain/analytics/repositories/analytics-repository";
import { DashboardData } from "@/domain/analytics/entities/analytics";

describe("GenerateAIInsight UseCase", () => {
  let useCase: GenerateAIInsight;
  let mockRepo: AnalyticsRepository;

  const mockBaseData: DashboardData = {
    key_metrics: {
      totalRevenue: 5000,
      totalOrders: 20,
      aov: 250,
      avgRating: 4.8,
      revenueGrowthPercentage: 15
    },
    sections: {
      products: {
        bestSelling: [],
        topRevenue: [],
        lowConversion: [],
        outOfStockFrequency: { totalVariants: 5, outOfStockVariants: 0, percentage: 0 },
        stockOutImpact: []
      }
    },
    insight: null
  };

  beforeEach(() => {
    vi.clearAllMocks();

    mockRepo = {
      getDashboardData: vi.fn(),
      logProductView: vi.fn(),
      getCompetitorBenchmark: vi.fn(),
      saveWeeklyInsight: vi.fn(),
      getWeeklyInsight: vi.fn(),
      batchUpdateReviewSentiments: vi.fn()
    };

    useCase = new GenerateAIInsight(mockRepo);
  });

  it("should recommend review response when avgRating is low (< 4.5)", async () => {
    const testData = {
      ...mockBaseData,
      key_metrics: { ...mockBaseData.key_metrics, avgRating: 4.2 }
    };
    vi.mocked(mockRepo.getDashboardData).mockResolvedValue(testData);

    const result = await useCase.execute("seller-1");

    expect(result).toContain("Your average store rating is 4.2");
    expect(result).toContain("responding to recent customer reviews");
    expect(mockRepo.saveWeeklyInsight).toHaveBeenCalledWith("seller-1", result);
  });

  it("should recommend product optimization when low conversion products exist", async () => {
    const testData = {
      ...mockBaseData,
      sections: {
        ...mockBaseData.sections,
        products: {
          bestSelling: [],
          topRevenue: [],
          lowConversion: [{ productId: "p1", title: "Handcrafted Plate", views: 50, sales: 1, conversionRate: 0.02 }],
          outOfStockFrequency: { totalVariants: 5, outOfStockVariants: 0, percentage: 0 },
          stockOutImpact: []
        }
      }
    };
    vi.mocked(mockRepo.getDashboardData).mockResolvedValue(testData);

    const result = await useCase.execute("seller-1");

    expect(result).toContain('Your product "Handcrafted Plate" has views but low sales');
    expect(result).toContain("Try refining its description");
    expect(mockRepo.saveWeeklyInsight).toHaveBeenCalledWith("seller-1", result);
  });

  it("should recommend bundles when Average Order Value (AOV) is low (< 500)", async () => {
    const testData = {
      ...mockBaseData,
      key_metrics: { ...mockBaseData.key_metrics, aov: 350 }
    };
    vi.mocked(mockRepo.getDashboardData).mockResolvedValue(testData);

    const result = await useCase.execute("seller-1");

    expect(result).toContain("Your average order value is ₹350");
    expect(result).toContain("Try offering product bundles");
    expect(mockRepo.saveWeeklyInsight).toHaveBeenCalledWith("seller-1", result);
  });
});
