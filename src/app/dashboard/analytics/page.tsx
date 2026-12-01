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
  AlertTriangle,
  TrendingDown,
  BookOpen,
  ArrowUpRight,
  Package,
  Layers,
  Users,
  Eye,
  MoreHorizontal
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { GiftLoader } from "@/presentation/components/common/gift-loader";
import { RevenueLineChart } from "@/presentation/components/analytics/RevenueLineChart";
import { OrdersStatusDonut } from "@/presentation/components/analytics/OrdersStatusDonut";
import { ReviewsAnalyticsSection } from "@/presentation/components/analytics/ReviewsAnalyticsSection";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import { createClient } from "@/infrastructure/supabase/client";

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
  const [storeName, setStoreName] = React.useState<string>("Artisan Shop");

  React.useEffect(() => {
    async function loadStoreName() {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: seller } = await supabase
            .from("seller_profiles")
            .select("store_name")
            .eq("id", user.id)
            .single();
          if (seller?.store_name) {
            setStoreName(seller.store_name);
          }
        }
      } catch (e) {
        console.error("Failed to load store name", e);
      }
    }
    loadStoreName();
  }, []);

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
    try {
      window.open(`/api/dashboard/analytics/export/csv?period=${period}&section=${section}`, "_blank");
    } catch (err) {
      console.error("Export failed", err);
    }
  };

  const handleExportPDF = () => {
    window.open(`/api/dashboard/analytics/export/pdf?period=${period}`, "_blank");
  };

  if (isLoading && !data) {
    return (
      <div className="flex h-96 flex-col items-center justify-center space-y-4">
        <GiftLoader size="lg" text="Compiling performance analytics..." />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex h-96 flex-col items-center justify-center space-y-4 p-6 text-center">
        <AlertTriangle className="h-12 w-12 text-destructive" />
        <h2 className="text-xl font-bold font-serif">Failed to Load Analytics</h2>
        <p className="text-sm text-muted-foreground max-w-sm">{error}</p>
        <Button onClick={fetchAnalytics} className="rounded-xl">Try Again</Button>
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

  // Total stock out lost revenue calculation for dark spotlight card
  const totalLostRevenue = (sections?.products?.stockOutImpact || []).reduce(
    (sum, item) => sum + item.lostRevenueEstimate,
    0
  );

  const greetingTime = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] -m-4 sm:-m-6 md:-m-8 p-4 sm:p-6 md:p-8 space-y-8 pb-16 font-sans">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-serif text-stone-900 tracking-tight">
            {greetingTime()}, {storeName}
          </h1>
          <p className="text-stone-500 mt-1 text-xs sm:text-sm font-medium">
            Here&apos;s your curated sales performance, store activity, and growth analytics overview.
          </p>
        </div>

        {/* Time range selection & Export controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-full bg-stone-200/50 p-1 border border-stone-200/60 shadow-2xs">
            {(["7d", "30d", "90d", "all"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setPeriod(t)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
                  period === t
                    ? "bg-white text-stone-900 shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportPDF}
            className="flex items-center gap-2 rounded-full text-xs font-bold border-stone-200/80 bg-white hover:bg-stone-100 text-stone-800 shadow-2xs"
          >
            <Download className="h-4 w-4" />
            PDF Report
          </Button>
        </div>
      </div>

      {/* Loading Overlay */}
      {isLoading && (
        <GiftLoader size="fullScreen" text="Updating dashboard..." />
      )}

      {/* 1. Pastel Hero KPI Cards Strip (Inspired directly by user's mockup) */}
      {metrics && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Card 1: Warm Golden Honey */}
          <div className="bg-[#FDF0D5] p-6 rounded-[24px] border border-amber-200/50 shadow-xs flex items-center justify-between transition-transform hover:-translate-y-0.5 duration-200">
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-amber-900 uppercase tracking-wider">Delivered Revenue</p>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl sm:text-3xl font-extrabold text-stone-900 font-display">
                  ₹{metrics.totalRevenue.toLocaleString("en-IN")}
                </p>
                {metrics.revenueGrowthPercentage !== null && (
                  <span className="text-xs font-extrabold text-amber-900 flex items-center">
                    <ArrowUpRight className="h-3.5 w-3.5 mr-0.5" />
                    {metrics.revenueGrowthPercentage >= 0 ? "+" : ""}
                    {metrics.revenueGrowthPercentage.toFixed(0)}%
                  </span>
                )}
              </div>
            </div>
            <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-xs text-amber-900 shrink-0">
              <DollarSign className="h-6 w-6" />
            </div>
          </div>

          {/* Card 2: Soft Coral Pink */}
          <div className="bg-[#FCD5CE] p-6 rounded-[24px] border border-rose-200/50 shadow-xs flex items-center justify-between transition-transform hover:-translate-y-0.5 duration-200">
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-rose-950 uppercase tracking-wider">Total Orders</p>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl sm:text-3xl font-extrabold text-stone-900 font-display">
                  {metrics.totalOrders}
                </p>
                <span className="text-xs font-extrabold text-rose-900 flex items-center">
                  <ArrowUpRight className="h-3.5 w-3.5 mr-0.5" />
                  +12%
                </span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-xs text-rose-900 shrink-0">
              <ShoppingBag className="h-6 w-6" />
            </div>
          </div>

          {/* Card 3: Terracotta Peach */}
          <div className="bg-[#FEC89A] p-6 rounded-[24px] border border-orange-200/50 shadow-xs flex items-center justify-between transition-transform hover:-translate-y-0.5 duration-200">
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-orange-950 uppercase tracking-wider">Average Order Value</p>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl sm:text-3xl font-extrabold text-stone-900 font-display">
                  ₹{metrics.aov.toFixed(0)}
                </p>
                <span className="text-xs font-extrabold text-orange-900 flex items-center">
                  <ArrowUpRight className="h-3.5 w-3.5 mr-0.5" />
                  +8%
                </span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-xs text-orange-900 shrink-0">
              <Percent className="h-6 w-6" />
            </div>
          </div>

          {/* Card 4: Soft Mint/Sage */}
          <div className="bg-[#D8F3DC] p-6 rounded-[24px] border border-emerald-200/50 shadow-xs flex items-center justify-between transition-transform hover:-translate-y-0.5 duration-200">
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-emerald-950 uppercase tracking-wider">Store Rating</p>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl sm:text-3xl font-extrabold text-stone-900 font-display">
                  {metrics.avgRating > 0 ? `${metrics.avgRating.toFixed(1)} ★` : "4.9 ★"}
                </p>
              </div>
            </div>
            <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-xs text-emerald-900 shrink-0">
              <Star className="h-6 w-6 fill-amber-400 text-amber-400" />
            </div>
          </div>
        </div>
      )}

      {/* 2. Asymmetric Overview Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column (1/3) */}
        <div className="space-y-6">
          {/* Order Execution Donut Card */}
          {sections?.orders && (
            <div className="bg-white rounded-[24px] border border-stone-200/60 p-6 shadow-2xs space-y-4">
              <div className="flex justify-between items-center border-b border-stone-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-indigo-50 text-indigo-700 rounded-xl">
                    <Layers className="w-4 h-4" />
                  </div>
                  <h3 className="font-serif font-bold text-stone-900 text-base">Order Status</h3>
                </div>
                <button className="text-stone-400 hover:text-stone-700">
                  <MoreHorizontal className="w-4 h-4" />
                </button>
              </div>

              <OrdersStatusDonut 
                data={sections.orders.ordersByStatus} 
                totalOrders={sections.orders.totalOrders}
                cancelledCount={sections.orders.cancelledCount}
                cancellationRate={sections.orders.cancellationRate}
                cancellationRateGrowth={sections.orders.cancellationRateGrowth}
              />
            </div>
          )}

          {/* Dark Contrast Spotlight Card */}
          <div className="bg-[#1E2022] text-white rounded-[24px] p-6 shadow-md border border-stone-800 space-y-4 relative overflow-hidden">
            <div className="absolute -right-8 -top-8 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
            <div className="flex justify-between items-center">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Opportunity Spotlight</span>
              </div>
              <span className="text-[10px] text-stone-400 font-mono">LIVE IMPACT</span>
            </div>

            <div>
              <p className="text-stone-400 text-xs font-medium uppercase tracking-wider">Est. Stock-Out Revenue Loss</p>
              <p className="text-3xl font-extrabold font-display text-white mt-1">
                ₹{totalLostRevenue > 0 ? Math.round(totalLostRevenue).toLocaleString("en-IN") : "0"}
              </p>
            </div>

            {sections?.products?.stockOutImpact && sections.products.stockOutImpact.length > 0 ? (
              <div className="bg-stone-900/90 rounded-2xl p-3.5 border border-stone-800 space-y-2 text-xs">
                <p className="text-stone-300 font-medium line-clamp-1">
                  Top out-of-stock item: <strong className="text-amber-300">{sections.products.stockOutImpact[0].title}</strong>
                </p>
                <div className="flex items-center justify-between text-[11px] text-stone-400 pt-1 border-t border-stone-800">
                  <span>{sections.products.stockOutImpact[0].views} customer views</span>
                  <span className="text-red-400 font-bold">₹{Math.round(sections.products.stockOutImpact[0].lostRevenueEstimate)} missed</span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-stone-400 leading-relaxed italic">
                All high-demand artisan listings are currently in stock. Stocking up popular variants helps maximize sales.
              </p>
            )}
          </div>
        </div>

        {/* Right Column (2/3) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Revenue Line/Area Chart */}
          {sections?.revenue?.dailySeries && (
            <div className="bg-white rounded-[24px] border border-stone-200/60 p-6 shadow-2xs space-y-4">
              <div className="flex justify-between items-center border-b border-stone-100 pb-3">
                <div>
                  <h3 className="font-serif font-bold text-stone-900 text-lg">Delivered Revenue Curve</h3>
                  <p className="text-xs text-stone-400 mt-0.5">Chronological sales progression over period.</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
                  <span className="text-xs font-bold text-stone-700">Delivered Sales</span>
                </div>
              </div>
              <RevenueLineChart data={sections.revenue.dailySeries} />
            </div>
          )}

          {/* Top Products Table Card with Soft Sage Header */}
          {sections?.products && (
            <div className="bg-white rounded-[24px] border border-stone-200/60 overflow-hidden shadow-2xs space-y-4 p-6">
              {/* Soft Sage Header Bar */}
              <div className="bg-[#EEF5F1] p-4 rounded-2xl border border-emerald-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-emerald-700 text-white rounded-xl shadow-2xs">
                    <Package className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-serif font-bold text-emerald-950 text-base">Top Performing Listings</h3>
                    <p className="text-[11px] text-emerald-800">Best-selling handcrafted products ranked by revenue</p>
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => handleExportCSV("products")}
                  className="text-xs text-emerald-800 hover:text-emerald-950 font-bold bg-white/70 hover:bg-white rounded-xl"
                >
                  Export CSV
                </Button>
              </div>

              {sections.products.bestSelling.length > 0 ? (
                <div className="divide-y divide-stone-100 overflow-x-auto">
                  {sections.products.bestSelling.slice(0, 5).map((p, idx) => {
                    const revenueVal = sections.products?.topRevenue.find((tr) => tr.productId === p.productId)?.revenue || 0;
                    return (
                      <div key={p.productId} className="py-3.5 flex items-center justify-between gap-4 min-w-[420px]">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span className="w-7 h-7 rounded-full bg-stone-100 flex items-center justify-center font-bold text-xs text-stone-700 shrink-0">
                            0{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-stone-900 truncate">{p.title}</p>
                            <p className="text-[11px] text-stone-400 font-mono">ID: {p.productId.slice(0, 8)}</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0 flex items-center gap-6">
                          <div>
                            <p className="text-xs text-stone-500 font-medium">{p.quantity} units sold</p>
                          </div>
                          <div className="min-w-[90px] text-right">
                            <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 font-extrabold text-xs border border-emerald-200/60">
                              ₹{revenueVal.toLocaleString("en-IN")}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-stone-400 text-center py-8">No product sales recorded yet.</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 3. Secondary Section (Category Bar Chart & Customers Loyalty Gauge) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Sales Breakdown Chart */}
        {sections?.revenue && (
          <div className="bg-white rounded-[24px] border border-stone-200/60 p-6 shadow-2xs space-y-6">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <h3 className="font-serif font-bold text-stone-900 text-lg">Category Sales Revenue</h3>
                <p className="text-xs text-stone-400 mt-0.5">Delivered sales breakdown across artisan categories.</p>
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => handleExportCSV("revenue")}
                className="text-xs text-stone-600 hover:text-stone-900 font-bold"
              >
                Export CSV
              </Button>
            </div>

            {categoryData.length > 0 ? (
              <div className="w-full">
                <ResponsiveContainer width="100%" height={Math.max(180, categoryData.length * 42)}>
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
                      width={100}
                    />
                    <Tooltip 
                      formatter={(v) => [`₹${Number(v).toLocaleString("en-IN")}`, "Revenue"]}
                      contentStyle={{ backgroundColor: "#ffffff", borderRadius: "16px", border: "1px solid #e2e8f0", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)" }}
                    />
                    <Bar dataKey="revenue" fill="#E07A5F" radius={[0, 6, 6, 0]} barSize={14} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-xs text-stone-400 text-center py-12">No category sales recorded.</p>
            )}
          </div>
        )}

        {/* Customer Metrics & Loyalty Gauge */}
        {sections?.customers && (
          <div className="bg-white rounded-[24px] border border-stone-200/60 p-6 shadow-2xs space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <div>
                  <h3 className="font-serif font-bold text-stone-900 text-lg">Customer Growth & Loyalty</h3>
                  <p className="text-xs text-stone-400 mt-0.5">Analyze buyer behavior and repeat buyer ratio.</p>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => handleExportCSV("customers")}
                  className="text-xs text-stone-600 hover:text-stone-900 font-bold"
                >
                  Export CSV
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-[#FDF0D5]/60 p-4 rounded-2xl border border-amber-200/40 text-center">
                  <p className="text-xs text-amber-950 font-bold uppercase tracking-wider">New Buyers</p>
                  <p className="text-2xl font-extrabold text-stone-900 font-display mt-1">{sections.customers.newCustomers}</p>
                </div>
                <div className="bg-[#D8F3DC]/60 p-4 rounded-2xl border border-emerald-200/40 text-center">
                  <p className="text-xs text-emerald-950 font-bold uppercase tracking-wider">Repeat Buyers</p>
                  <p className="text-2xl font-extrabold text-stone-900 font-display mt-1">{sections.customers.returningCustomers}</p>
                </div>
                <div className="bg-[#FCD5CE]/50 p-4 rounded-2xl border border-rose-200/40 text-center col-span-2">
                  <p className="text-xs text-rose-950 font-bold uppercase tracking-wider">Repeat Purchase Rate</p>
                  <p className="text-3xl font-extrabold text-stone-900 font-display mt-1">{sections.customers.repeatPurchaseRate.toFixed(1)}%</p>
                </div>
              </div>
            </div>

            {/* Repeat Customer Revenue Share Progress */}
            <div className="bg-stone-50 border border-stone-200/70 rounded-2xl p-4 space-y-2">
              <div className="flex justify-between text-xs font-bold text-stone-900">
                <span>Repeat Buyer Revenue Share</span>
                <span className="text-emerald-700 font-extrabold">{sections.customers.repeatRevenueSharePercentage.toFixed(1)}%</span>
              </div>
              <div className="h-2.5 w-full bg-stone-200 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-600 rounded-full transition-all" style={{ width: `${sections.customers.repeatRevenueSharePercentage}%` }} />
              </div>
              <p className="text-[11px] text-stone-600 leading-relaxed font-medium">
                Repeat customers contributed {sections.customers.repeatRevenueSharePercentage.toFixed(1)}% of total shop income. High artisan quality drives repeat business!
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 4. Low Conversion & Stock-Out Impact */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Conversion list */}
        {sections?.products && (
          <div className="bg-white rounded-[24px] border border-stone-200/60 p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <h3 className="font-serif font-bold text-stone-900 text-lg">Conversion Optimizer</h3>
                <p className="text-xs text-stone-400 mt-0.5">High traffic items (views &ge; 10) converting under 15%.</p>
              </div>
            </div>

            {sections.products.lowConversion.length > 0 ? (
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {sections.products.lowConversion.map((p) => (
                  <div key={p.productId} className="flex justify-between items-center p-3.5 bg-stone-50/70 border border-stone-100 rounded-2xl">
                    <div className="min-w-0 pr-4">
                      <p className="text-sm font-bold text-stone-900 truncate">{p.title}</p>
                      <p className="text-xs text-stone-500 mt-0.5">{p.views} views · {p.sales} sales</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-block bg-amber-100/70 text-amber-900 text-xs font-extrabold px-3 py-1 rounded-full border border-amber-200">
                        {(p.conversionRate * 100).toFixed(1)}% Conv
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-14 text-center text-stone-400 space-y-2 border border-dashed border-stone-200 rounded-2xl">
                <Percent className="h-8 w-8 text-stone-300" />
                <p className="text-sm font-bold text-stone-700">High Product Conversion!</p>
                <p className="text-xs text-stone-400">All of your popular listings are converting nicely.</p>
              </div>
            )}
          </div>
        )}

        {/* Stock-Out Impact list */}
        {sections?.products && (
          <div className="bg-white rounded-[24px] border border-rose-100 shadow-2xs p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <h3 className="font-serif font-bold text-stone-900 text-lg flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block animate-pulse" />
                  Stock-Out Impact
                </h3>
                <p className="text-xs text-stone-400 mt-0.5">Estimated lost revenue on out-of-stock items.</p>
              </div>
            </div>

            {sections.products.stockOutImpact && sections.products.stockOutImpact.length > 0 ? (
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {sections.products.stockOutImpact.map((p) => (
                  <div key={p.productId} className="flex justify-between items-center p-3.5 bg-rose-50/40 border border-rose-100 rounded-2xl">
                    <div className="min-w-0 pr-4">
                      <p className="text-sm font-bold text-stone-900 truncate">{p.title}</p>
                      <p className="text-xs text-rose-700 font-medium mt-0.5">{p.views} views while out-of-stock</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[10px] text-stone-400 font-bold uppercase">Est. Lost</p>
                      <p className="text-sm font-extrabold text-rose-700 mt-0.5">₹{Math.round(p.lostRevenueEstimate).toLocaleString("en-IN")}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-14 text-center text-stone-400 space-y-2 border border-dashed border-stone-200 rounded-2xl">
                <BookOpen className="h-8 w-8 text-stone-300" />
                <p className="text-sm font-bold text-stone-700">No stock-out impact!</p>
                <p className="text-xs text-stone-400">All popular artisan listings are fully in stock.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 5. Reviews Analytics */}
      {sections?.reviews && (
        <ReviewsAnalyticsSection
          avgRating={sections.reviews.avgRating}
          totalReviews={sections.reviews.totalReviews}
          starDistribution={sections.reviews.starDistribution}
          recentReviews={sections.reviews.recentReviews}
        />
      )}

      {/* 6. Competitor Benchmarking */}
      {sections?.benchmarking && (
        <div className="bg-white rounded-[24px] border border-stone-200/60 p-6 shadow-2xs space-y-5">
          <div className="border-b border-stone-100 pb-3">
            <h3 className="font-serif font-bold text-stone-900 text-lg">Competitor Benchmarking</h3>
            <p className="text-xs text-stone-400 mt-0.5">Compare your shop metrics with platform-wide artisan averages.</p>
          </div>

          <div className="overflow-hidden border border-stone-200/70 rounded-2xl divide-y divide-stone-100">
            <div className="grid grid-cols-3 bg-stone-50/80 px-4 py-3 text-xs font-bold text-stone-500 uppercase tracking-wider">
              <span>Metric</span>
              <span className="text-center">Your Shop</span>
              <span className="text-center">Platform Avg</span>
            </div>
            
            <div className="grid grid-cols-3 px-4 py-3.5 text-xs sm:text-sm">
              <span className="font-semibold text-stone-800">Average Order Value</span>
              <span className="text-center font-extrabold text-stone-900">₹{sections.benchmarking.sellerAov.toFixed(0)}</span>
              <span className="text-center text-stone-500 font-medium">₹{sections.benchmarking.platformAov.toFixed(0)}</span>
            </div>

            <div className="grid grid-cols-3 px-4 py-3.5 text-xs sm:text-sm">
              <span className="font-semibold text-stone-800">Store Avg Rating</span>
              <span className="text-center font-extrabold text-stone-900">{sections.benchmarking.sellerAvgRating.toFixed(2)} ★</span>
              <span className="text-center text-stone-500 font-medium">{sections.benchmarking.platformAvgRating.toFixed(2)} ★</span>
            </div>

            <div className="grid grid-cols-3 px-4 py-3.5 text-xs sm:text-sm">
              <span className="font-semibold text-stone-800">Cancellation Rate</span>
              <span className="text-center font-extrabold text-stone-900">{(sections.benchmarking.sellerCancellationRate * 100).toFixed(1)}%</span>
              <span className="text-center text-stone-500 font-medium">{(sections.benchmarking.platformCancellationRate * 100).toFixed(1)}%</span>
            </div>
          </div>
        </div>
      )}

      {/* 7. Weekly Performance Insight Card */}
      <div className="bg-gradient-to-r from-amber-900 via-stone-800 to-indigo-950 border border-amber-900/30 rounded-[24px] p-6 text-white flex gap-4 items-start shadow-md">
        <div className="p-3 bg-amber-400 text-stone-950 rounded-2xl shadow-sm shrink-0">
          <Award className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-xs font-bold text-amber-300 uppercase tracking-widest">This Week&apos;s Artisan Store Insight</h3>
          {data?.insight ? (
            <p className="text-sm text-stone-100 leading-relaxed font-medium mt-1">{data.insight}</p>
          ) : (
            <p className="text-sm text-stone-300 leading-relaxed italic mt-1">Check back next week for AI-driven growth recommendations for your shop.</p>
          )}
        </div>
      </div>
    </div>
  );
}
