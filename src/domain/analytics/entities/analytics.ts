export interface RevenueByProduct {
  productId: string;
  title: string;
  revenue: number;
}

export interface RevenueByCategory {
  category: string;
  revenue: number;
}

export interface RevenueByPriceRange {
  range: string;
  count: number;
  revenue: number;
}

export interface RevenueAnalytics {
  totalRevenue: number;
  growthPercentage: number | null; // null if previous period has 0 revenue or all-time
  revenueByProduct: RevenueByProduct[];
  revenueByCategory: RevenueByCategory[];
  revenueByPriceRange: RevenueByPriceRange[];
  dailySeries: { date: string; revenue: number }[];
}

export interface OrdersByStatus {
  status: string;
  count: number;
}

export interface OrderTypeBreakdown {
  directCount: number;
  directRevenue: number;
  customCount: number;
  customRevenue: number;
}

export interface OrderAnalytics {
  totalOrders: number;
  ordersByStatus: OrdersByStatus[];
  aov: number;
  cancellationRate: number;
  cancelledCount: number;
  cancellationRateGrowth: number | null;
  orderTypeBreakdown: OrderTypeBreakdown;
}

export interface BestSellingProduct {
  productId: string;
  title: string;
  quantity: number;
}

export interface TopRevenueProduct {
  productId: string;
  title: string;
  revenue: number;
}

export interface LowConversionProduct {
  productId: string;
  title: string;
  views: number;
  sales: number;
  conversionRate: number;
}

export interface OutOfStockFrequency {
  totalVariants: number;
  outOfStockVariants: number;
  percentage: number;
}

export interface StockOutImpactProduct {
  productId: string;
  title: string;
  views: number;
  price: number;
  lostRevenueEstimate: number;
}

export interface ProductPerformance {
  bestSelling: BestSellingProduct[];
  topRevenue: TopRevenueProduct[];
  lowConversion: LowConversionProduct[];
  outOfStockFrequency: OutOfStockFrequency;
  stockOutImpact: StockOutImpactProduct[];
}

export interface CustomerSpend {
  buyerId: string;
  name: string;
  totalSpent: number;
}

export interface CustomerAnalytics {
  uniqueBuyers: number;
  newCustomers: number;
  returningCustomers: number;
  repeatPurchaseRate: number;
  customerLifetimeValue: CustomerSpend[];
  topSpenders: CustomerSpend[];
  repeatRevenueSharePercentage: number;
}

export interface ReviewSentimentCounts {
  positive: number;
  neutral: number;
  negative: number;
}

export interface RecentReview {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  buyerName: string;
}

export interface ReviewAnalytics {
  avgRating: number;
  totalReviews: number;
  starDistribution: Record<number, number>;
  recentSentiment: ReviewSentimentCounts;
  recentReviews: RecentReview[];
}

export interface CompetitorBenchmark {
  sellerAov: number;
  platformAov: number;
  sellerAvgRating: number;
  platformAvgRating: number;
  sellerCancellationRate: number;
  platformCancellationRate: number;
}

export interface DashboardData {
  key_metrics: {
    totalRevenue: number;
    totalOrders: number;
    aov: number;
    avgRating: number;
    revenueGrowthPercentage: number | null;
  };
  sections: {
    revenue?: RevenueAnalytics;
    orders?: OrderAnalytics;
    products?: ProductPerformance;
    customers?: CustomerAnalytics;
    reviews?: ReviewAnalytics;
    benchmarking?: CompetitorBenchmark;
  };
  insight?: string | null;
}
