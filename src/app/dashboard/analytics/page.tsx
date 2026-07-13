"use client";

import * as React from "react";
import { 
  TrendingUp, 
  ShoppingBag, 
  Star, 
  DollarSign, 
  Loader2, 
  Download, 
  Award,
  Percent,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  TrendingDown,
  BookOpen
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { RevenueLineChart } from "@/presentation/components/analytics/RevenueLineChart";
import { OrdersStatusDonut } from "@/presentation/components/analytics/OrdersStatusDonut";
import { ReviewsAnalyticsSection } from "@/presentation/components/analytics/ReviewsAnalyticsSection";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";

interface KeyMetrics {
  totalRevenue: number;
  totalOrders: number;
  aov: number;
  avgRating: number;
  revenueGrowthPercentage: number | null;
}

interface RevenueByCategory {
  category: string;
  revenue: number;
}

interface RevenueByProduct {
  productId: string;
  title: string;
  revenue: number;
}

interface RevenueByPriceRange {
  range: string;
  count: number;
  revenue: number;
}

interface OrdersByStatus {
  status: string;
  count: number;
}

interface BestSellingProduct {
  productId: string;
  title: string;
  quantity: number;
}

interface TopRevenueProduct {
  productId: string;
  title: string;
  revenue: number;
}

interface LowConversionProduct {
  productId: string;
  title: string;
  views: number;
  sales: number;
  conversionRate: number;
}

interface OutOfStockFrequency {
  totalVariants: number;
  outOfStockVariants: number;
  percentage: number;
}

interface StockOutImpactProduct {
  productId: string;
  title: string;
  views: number;
  price: number;
  lostRevenueEstimate: number;
}

interface CustomerSpend {
  buyerId: string;
  name: string;
  totalSpent: number;
}

interface CompetitorBenchmark {
  sellerAov: number;
  platformAov: number;
  sellerAvgRating: number;
  platformAvgRating: number;
  sellerCancellationRate: number;
  platformCancellationRate: number;
}

interface RecentReview {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  buyerName: string;
}

interface AnalyticsData {
  key_metrics: KeyMetrics;
  sections: {
    revenue?: {
      totalRevenue: number;
      growthPercentage: number | null;
      revenueByProduct: RevenueByProduct[];
      revenueByCategory: RevenueByCategory[];
      revenueByPriceRange: RevenueByPriceRange[];
      dailySeries: { date: string; revenue: number }[];
    };
    orders?: {
      totalOrders: number;
      ordersByStatus: OrdersByStatus[];
      aov: number;
      cancellationRate: number;
      cancelledCount: number;
      cancellationRateGrowth: number | null;
      orderTypeBreakdown: {
        directCount: number;
        directRevenue: number;
        customCount: number;
        customRevenue: number;
      };
    };
    products?: {
      bestSelling: BestSellingProduct[];
      topRevenue: TopRevenueProduct[];
      lowConversion: LowConversionProduct[];
      outOfStockFrequency: OutOfStockFrequency;
      stockOutImpact: StockOutImpactProduct[];
    };
    customers?: {
      uniqueBuyers: number;
      newCustomers: number;
      returningCustomers: number;
      repeatPurchaseRate: number;
      customerLifetimeValue: CustomerSpend[];
      topSpenders: CustomerSpend[];
      repeatRevenueSharePercentage: number;
    };
    reviews?: {
      avgRating: number;
      totalReviews: number;
      starDistribution: Record<number, number>;
      recentSentiment: {
        positive: number;
        neutral: number;
        negative: number;
      };
      recentReviews: RecentReview[];
    };
    benchmarking?: CompetitorBenchmark;
  };
  insight?: string | null;
}

export default function AnalyticsDashboardPage() {
  const [period, setPeriod] = React.useState<"7d" | "30d" | "90d" | "all">("30d");
  const [data, setData] = React.useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [exportingSection, setExportingSection] = React.useState<string | null>(null);

  const fetchAnalytics = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/dashboard/analytics?period=${period}`);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to load dashboard data.");
      }
      setData(json.data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [period]);

  React.useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const handleExportCSV = async (section: string) => {
    setExportingSection(section);
    try {
      window.open(`/api/dashboard/analytics/export/csv?period=${period}&section=${section}`, "_blank");
    } catch (err) {
      console.error("Export failed", err);
    } finally {
      setExportingSection(null);
    }
  };

  const handleExportPDF = () => {
    window.open(`/api/dashboard/analytics/export/pdf?period=${period}`, "_blank");
  };

  if (isLoading && !data) {
    return (
      <div className="flex h-96 flex-col items-center justify-center space-y-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-sm text-gray-500">Compiling performance analytics...</p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex h-96 flex-col items-center justify-center space-y-4 p-6 text-center">
        <AlertTriangle className="h-12 w-12 text-destructive" />
        <h2 className="text-xl font-bold">Failed to Load Analytics</h2>
        <p className="text-sm text-muted-foreground max-w-sm">{error}</p>
        <Button onClick={fetchAnalytics}>Try Again</Button>
      </div>
    );
  }

  const metrics = data?.key_metrics;
  const sections = data?.sections;

  // Format category breakdown data for Recharts horizontal bar chart
  const categoryData = (sections?.revenue?.revenueByCategory || [])
    .map((c) => ({
      name: c.category,
      revenue: c.revenue,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  // Type breakdown helper variables
  const typeBreakdown = sections?.orders?.orderTypeBreakdown;
  const totalTypeCount = typeBreakdown ? typeBreakdown.directCount + typeBreakdown.customCount : 0;
  const directCountRatio = totalTypeCount > 0 ? (typeBreakdown!.directCount / totalTypeCount) * 100 : 50;
  const customCountRatio = totalTypeCount > 0 ? (typeBreakdown!.customCount / totalTypeCount) * 100 : 50;

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Performance Analytics</h1>
          <p className="text-gray-500 mt-1 text-sm">Analyze sales, conversion rates, customer metrics, and shop rating trends.</p>
        </div>
        <div className="flex items-center gap-3 self-start md:self-auto">
          {/* Time range selection */}
          <div className="inline-flex rounded-xl bg-gray-100 p-1 border">
            {(["7d", "30d", "90d", "all"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setPeriod(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
                  period === t
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-500 hover:text-gray-900"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <Button variant="outline" size="sm" onClick={handleExportPDF} className="flex items-center gap-2 rounded-xl">
            <Download className="h-4 w-4" />
            PDF Report
          </Button>
        </div>
      </div>

      {/* Loading Overlay */}
      {isLoading && (
        <div className="fixed inset-0 bg-white/40 backdrop-blur-[1px] flex items-center justify-center z-50">
          <div className="bg-white p-4 rounded-2xl shadow-xl border flex items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <span className="text-sm font-semibold text-gray-700">Updating dashboard...</span>
          </div>
        </div>
      )}

      {/* 1. Key Metrics Strip */}
      {metrics && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Revenue */}
          <div className="bg-white p-6 rounded-2xl border shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl">
                <DollarSign className="h-6 w-6" />
              </div>
              {metrics.revenueGrowthPercentage !== null && (
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1 ${
                  metrics.revenueGrowthPercentage >= 0 
                    ? "bg-green-50 text-green-700" 
                    : "bg-red-50 text-red-700"
                }`}>
                  {metrics.revenueGrowthPercentage >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {Math.abs(metrics.revenueGrowthPercentage).toFixed(1)}%
                </span>
              )}
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Delivered Revenue</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">₹{metrics.totalRevenue.toLocaleString()}</p>
            </div>
          </div>

          {/* Orders */}
          <div className="bg-white p-6 rounded-2xl border shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="p-2.5 bg-indigo-50 text-indigo-700 rounded-xl">
                <ShoppingBag className="h-6 w-6" />
              </div>
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Total Orders</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{metrics.totalOrders}</p>
            </div>
          </div>

          {/* AOV */}
          <div className="bg-white p-6 rounded-2xl border shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="p-2.5 bg-amber-50 text-amber-700 rounded-xl">
                <Percent className="h-6 w-6" />
              </div>
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Average Order Value</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">₹{metrics.aov.toFixed(2)}</p>
            </div>
          </div>

          {/* Avg Rating */}
          <div className="bg-white p-6 rounded-2xl border shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="p-2.5 bg-rose-50 text-rose-700 rounded-xl">
                <Star className="h-6 w-6" />
              </div>
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Store Rating</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{metrics.avgRating.toFixed(2)} / 5.0</p>
            </div>
          </div>
        </div>
      )}

      {/* 2. Revenue Line/Area Chart (Full Width) */}
      {sections?.revenue?.dailySeries && (
        <div className="bg-white rounded-2xl border shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center border-b pb-3">
            <div>
              <h3 className="font-bold text-gray-900 text-lg">Revenue Trend</h3>
              <p className="text-xs text-gray-400">Total delivered revenue over the selected period.</p>
            </div>
          </div>
          <RevenueLineChart data={sections.revenue.dailySeries} />
        </div>
      )}

      {/* 3. Category Breakdown & Top Products (Side by Side) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Category Breakdown (Upgraded to Horizontal Bar Chart) */}
        {sections?.revenue && (
          <div className="bg-white rounded-2xl border shadow-sm p-6 space-y-6">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-gray-900 text-lg">Category Sales</h3>
                <p className="text-xs text-gray-400">Delivered revenue breakdown by product categories.</p>
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => handleExportCSV("revenue")}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold"
              >
                Export CSV
              </Button>
            </div>

            {categoryData.length > 0 ? (
              <div className="w-full">
                <ResponsiveContainer width="100%" height={Math.max(160, categoryData.length * 40)}>
                  <BarChart
                    layout="vertical"
                    data={categoryData}
                    margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                  >
                    <XAxis type="number" tickFormatter={(v) => `₹${v}`} stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis
                      dataKey="name"
                      type="category"
                      stroke="#475569"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      width={90}
                    />
                    <Tooltip 
                      formatter={(v) => [`₹${Number(v).toLocaleString()}`, "Revenue"]}
                      contentStyle={{ backgroundColor: "#ffffff", borderRadius: "12px", border: "1px solid #e2e8f0" }}
                    />
                    <Bar dataKey="revenue" fill="#4f46e5" radius={[0, 4, 4, 0]} barSize={12} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-xs text-gray-400 text-center py-12">No category sales recorded.</p>
            )}
          </div>
        )}

        {/* Top Selling Products */}
        {sections?.products && (
          <div className="bg-white rounded-2xl border shadow-sm p-6 space-y-6">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-gray-900 text-lg">Top Products</h3>
                <p className="text-xs text-gray-400">Best performing products ranked by revenue.</p>
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => handleExportCSV("products")}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold"
              >
                Export CSV
              </Button>
            </div>

            {sections.products.bestSelling.length > 0 ? (
              <div className="divide-y max-h-72 overflow-y-auto pr-1">
                {sections.products.bestSelling.slice(0, 5).map((p, idx) => {
                  const revenueVal = sections.products?.topRevenue.find((tr) => tr.productId === p.productId)?.revenue || 0;
                  return (
                    <div key={p.productId} className="flex justify-between items-center py-3.5 first:pt-0 last:pb-0">
                      <div className="min-w-0 pr-4">
                        <p className="text-sm font-bold text-gray-900 truncate">
                          {idx + 1}. {p.title}
                        </p>
                        <p className="text-[10px] text-gray-400 uppercase tracking-widest mt-0.5">ID: {p.productId.slice(0, 8)}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-gray-900">₹{revenueVal.toLocaleString()}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{p.quantity} units sold</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-gray-400 text-center py-12">No product sales recorded.</p>
            )}
          </div>
        )}
      </div>

      {/* 4. Orders Donut (with Cancellation & Type Breakdown) & Customer Loyalty (Side by Side) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Orders Donut Card */}
        {sections?.orders && (
          <div className="bg-white rounded-2xl border shadow-sm p-6 space-y-6">
            <div>
              <h3 className="font-bold text-gray-900 text-lg">Order Diagnostics</h3>
              <p className="text-xs text-gray-400">Order execution, cancellations, and product sales type.</p>
            </div>
            
            <OrdersStatusDonut 
              data={sections.orders.ordersByStatus} 
              totalOrders={sections.orders.totalOrders}
              cancelledCount={sections.orders.cancelledCount}
              cancellationRate={sections.orders.cancellationRate}
              cancellationRateGrowth={sections.orders.cancellationRateGrowth}
            />

            {/* Direct vs Custom breakdown bar */}
            {typeBreakdown && (
              <div className="border-t pt-4 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">Order Type Breakdown</span>
                  <span className="text-xs font-semibold text-gray-600">Total units: {totalTypeCount}</span>
                </div>
                <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden flex">
                  <div className="h-full bg-indigo-600 transition-all" style={{ width: `${directCountRatio}%` }} title={`Direct: ${typeBreakdown.directCount}`} />
                  <div className="h-full bg-cyan-500 transition-all" style={{ width: `${customCountRatio}%` }} title={`Custom: ${typeBreakdown.customCount}`} />
                </div>
                <div className="flex justify-between text-xs font-medium">
                  <div className="flex items-center gap-1.5 text-indigo-700">
                    <span className="w-2.5 h-2.5 bg-indigo-600 rounded-full inline-block" />
                    <span>Direct: {typeBreakdown.directCount} units (₹{typeBreakdown.directRevenue.toLocaleString()})</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-cyan-700">
                    <span className="w-2.5 h-2.5 bg-cyan-500 rounded-full inline-block" />
                    <span>Custom: {typeBreakdown.customCount} units (₹{typeBreakdown.customRevenue.toLocaleString()})</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Customer Metrics & Repeat Customer gauge */}
        {sections?.customers && (
          <div className="bg-white rounded-2xl border shadow-sm p-6 space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <div>
                  <h3 className="font-bold text-gray-900 text-lg">Customers & Loyalty</h3>
                  <p className="text-xs text-gray-400">Analyze buyer behaviors and loyalty metrics.</p>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => handleExportCSV("customers")}
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold"
                >
                  Export CSV
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50/80 p-4 rounded-xl text-center">
                  <p className="text-xs text-gray-500 uppercase font-semibold tracking-wider">New Customers</p>
                  <p className="text-xl font-bold text-gray-900 mt-1">{sections.customers.newCustomers}</p>
                </div>
                <div className="bg-gray-50/80 p-4 rounded-xl text-center">
                  <p className="text-xs text-gray-500 uppercase font-semibold tracking-wider">Returning Customers</p>
                  <p className="text-xl font-bold text-gray-900 mt-1">{sections.customers.returningCustomers}</p>
                </div>
                <div className="bg-gray-50/80 p-4 rounded-xl text-center col-span-2">
                  <p className="text-xs text-gray-500 uppercase font-semibold tracking-wider">Repeat Purchase Rate</p>
                  <p className="text-2xl font-bold text-indigo-700 mt-1">{sections.customers.repeatPurchaseRate.toFixed(1)}%</p>
                </div>
              </div>
            </div>

            {/* Repeat Customer Revenue share gauge */}
            <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-4 space-y-2 mt-4">
              <div className="flex justify-between text-xs font-bold text-indigo-950">
                <span>Repeat Buyer Revenue Share</span>
                <span>{sections.customers.repeatRevenueSharePercentage.toFixed(1)}%</span>
              </div>
              <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${sections.customers.repeatRevenueSharePercentage}%` }} />
              </div>
              <p className="text-[10px] text-indigo-850 leading-relaxed font-medium">
                Repeat and returning customers generated {sections.customers.repeatRevenueSharePercentage.toFixed(1)}% of your total delivered sales. Keeping customers satisfied drives recurring income!
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 5. Low Conversion & Stock-Out Impact (Side by Side) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Low Conversion list */}
        {sections?.products && (
          <div className="bg-white rounded-2xl border shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-gray-900 text-lg">Conversion Optimizer</h3>
                <p className="text-xs text-gray-400">High traffic items (views &ge; 10) converting poorly (&lt; 15%).</p>
              </div>
            </div>

            {sections.products.lowConversion.length > 0 ? (
              <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
                {sections.products.lowConversion.map((p) => (
                  <div key={p.productId} className="flex justify-between items-center p-3 bg-gray-50/50 border rounded-xl">
                    <div className="min-w-0 pr-4">
                      <p className="text-sm font-semibold text-gray-900 truncate">{p.title}</p>
                      <p className="text-xs text-gray-500 mt-1">{p.views} views  |  {p.sales} units sold</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-block bg-amber-50 text-amber-700 text-xs font-bold px-2.5 py-1 rounded-md border border-amber-100">
                        {(p.conversionRate * 100).toFixed(1)}% Conv
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center text-gray-400 space-y-2 border border-dashed rounded-xl">
                <Percent className="h-8 w-8 text-gray-300" />
                <p className="text-sm font-bold text-gray-700">All products are converting well!</p>
                <p className="text-xs text-gray-400">None of your products meet the low conversion criteria.</p>
              </div>
            )}
          </div>
        )}

        {/* Stock-Out Impact list */}
        {sections?.products && (
          <div className="bg-white rounded-2xl border border-red-100 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-500 inline-block animate-pulse" />
                  Stock-Out Impact
                </h3>
                <p className="text-xs text-gray-400">Missed opportunities on currently out-of-stock variants.</p>
              </div>
            </div>

            {sections.products.stockOutImpact && sections.products.stockOutImpact.length > 0 ? (
              <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
                {sections.products.stockOutImpact.map((p) => (
                  <div key={p.productId} className="flex justify-between items-center p-3 bg-red-50/20 border border-red-100/30 rounded-xl">
                    <div className="min-w-0 pr-4">
                      <p className="text-sm font-semibold text-gray-900 truncate">{p.title}</p>
                      <p className="text-xs text-red-700 font-medium mt-1">{p.views} views while out-of-stock</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[10px] text-gray-400 uppercase font-bold">Est. Lost Revenue</p>
                      <p className="text-sm font-bold text-red-650 text-red-600 mt-0.5">₹{Math.round(p.lostRevenueEstimate).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center text-gray-400 space-y-2 border border-dashed rounded-xl">
                <BookOpen className="h-8 w-8 text-gray-300" />
                <p className="text-sm font-bold text-gray-700">No stock-out impact!</p>
                <p className="text-xs text-gray-400">All of your popular items are currently fully in stock.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 6. Reviews Analytics (Full Width) */}
      {sections?.reviews && (
        <ReviewsAnalyticsSection
          avgRating={sections.reviews.avgRating}
          totalReviews={sections.reviews.totalReviews}
          starDistribution={sections.reviews.starDistribution}
          recentReviews={sections.reviews.recentReviews}
        />
      )}

      {/* 7. Competitor Benchmarking (Full Width / Standalone) */}
      {sections?.benchmarking && (
        <div className="bg-white rounded-2xl border shadow-sm p-6 space-y-6">
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <h3 className="font-bold text-gray-900 text-lg">Competitor Benchmarking</h3>
              <p className="text-xs text-gray-400">Compare your shop indicators with platform-wide benchmarks.</p>
            </div>
          </div>

          <div className="overflow-hidden border rounded-xl divide-y">
            <div className="grid grid-cols-3 bg-gray-50/80 px-4 py-2.5 text-xs font-bold text-gray-500 uppercase tracking-wider">
              <span>Metric</span>
              <span className="text-center">Your Shop</span>
              <span className="text-center">Platform Avg</span>
            </div>
            
            <div className="grid grid-cols-3 px-4 py-3 text-sm">
              <span className="font-medium text-gray-700">Average Order Value</span>
              <span className="text-center font-bold text-gray-900">₹{sections.benchmarking.sellerAov.toFixed(0)}</span>
              <span className="text-center text-gray-500">₹{sections.benchmarking.platformAov.toFixed(0)}</span>
            </div>

            <div className="grid grid-cols-3 px-4 py-3 text-sm">
              <span className="font-medium text-gray-700">Store Avg Rating</span>
              <span className="text-center font-bold text-gray-900">{sections.benchmarking.sellerAvgRating.toFixed(2)}</span>
              <span className="text-center text-gray-500">{sections.benchmarking.platformAvgRating.toFixed(2)}</span>
            </div>

            <div className="grid grid-cols-3 px-4 py-3 text-sm">
              <span className="font-medium text-gray-700">Cancellation Rate</span>
              <span className="text-center font-bold text-gray-900">{(sections.benchmarking.sellerCancellationRate * 100).toFixed(1)}%</span>
              <span className="text-center text-gray-500">{(sections.benchmarking.platformCancellationRate * 100).toFixed(1)}%</span>
            </div>
          </div>
        </div>
      )}

      {/* 8. Weekly Performance Insight Card (Full Width, Bottom) */}
      <div className="bg-gradient-to-r from-indigo-50 via-purple-50 to-pink-50 border border-indigo-100 rounded-2xl p-6 flex gap-4 items-start shadow-sm">
        <div className="p-3 bg-indigo-500 text-white rounded-xl shadow-md shrink-0">
          <Award className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-indigo-950 uppercase tracking-wider">This Week&apos;s Store Insight</h3>
          {data?.insight ? (
            <p className="text-sm text-indigo-900 leading-relaxed font-medium mt-1">{data.insight}</p>
          ) : (
            <p className="text-sm text-indigo-700 leading-relaxed italic mt-1">Check back next week for personalized insights.</p>
          )}
        </div>
      </div>

    </div>
  );
}
