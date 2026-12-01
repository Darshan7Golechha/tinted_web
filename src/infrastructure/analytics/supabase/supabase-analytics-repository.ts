import { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "../../supabase/database.types";
import { AnalyticsRepository } from "@/domain/analytics/repositories/analytics-repository";
import {
  DashboardData,
  RevenueAnalytics,
  OrderAnalytics,
  ProductPerformance,
  CustomerAnalytics,
  ReviewAnalytics,
  CompetitorBenchmark,
  StockOutImpactProduct,
} from "@/domain/analytics/entities/analytics";

export class SupabaseAnalyticsRepository implements AnalyticsRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  private getPeriodDates(period: string): {
    currentStart: Date;
    currentEnd: Date;
    previousStart: Date | null;
    previousEnd: Date | null;
  } {
    const currentEnd = new Date();
    let currentStart = new Date();
    let previousStart: Date | null = null;
    let previousEnd: Date | null = null;

    if (period === "7d") {
      currentStart.setDate(currentEnd.getDate() - 7);
      previousEnd = new Date(currentStart);
      previousStart = new Date(previousEnd);
      previousStart.setDate(previousEnd.getDate() - 7);
    } else if (period === "30d") {
      currentStart.setDate(currentEnd.getDate() - 30);
      previousEnd = new Date(currentStart);
      previousStart = new Date(previousEnd);
      previousStart.setDate(previousEnd.getDate() - 30);
    } else if (period === "90d") {
      currentStart.setDate(currentEnd.getDate() - 90);
      previousEnd = new Date(currentStart);
      previousStart = new Date(previousEnd);
      previousStart.setDate(previousEnd.getDate() - 90);
    } else {
      // all time
      currentStart = new Date(0); // Epoch start
    }

    return { currentStart, currentEnd, previousStart, previousEnd };
  }

  async getDashboardData(
    sellerId: string,
    period: string,
    sections: string[]
  ): Promise<DashboardData> {
    const { currentStart, currentEnd, previousStart, previousEnd } =
      this.getPeriodDates(period);

    // Fetch all current period orders for the seller (caching or processing in memory)
    const { data: currentOrders, error: currentOrdersErr } = await this.supabase
      .from("orders")
      .select("id, buyer_id, total_price, status, created_at")
      .eq("seller_id", sellerId)
      .gte("created_at", currentStart.toISOString())
      .lte("created_at", currentEnd.toISOString());

    if (currentOrdersErr) {
      throw new Error(`Failed to fetch current orders: ${currentOrdersErr.message}`);
    }

    const ordersList = currentOrders || [];

    // Calculate core metrics to populate key_metrics
    const validRevenueStatuses = ["paid", "processing", "shipped", "delivered", "completed"];
    const deliveredOrders = ordersList.filter(
      (o) => validRevenueStatuses.includes(o.status)
    );
    const totalRevenue = deliveredOrders.reduce(
      (sum, o) => sum + Number(o.total_price),
      0
    );
    const totalOrders = ordersList.length;

    const nonCancelledOrders = ordersList.filter((o) => o.status !== "cancelled");
    const aov =
      nonCancelledOrders.length > 0
        ? nonCancelledOrders.reduce((sum, o) => sum + Number(o.total_price), 0) /
          nonCancelledOrders.length
        : 0;

    // Get average rating across vendor & product reviews for key metrics
    const [vendorRevRes, prodRevRes] = await Promise.all([
      this.supabase
        .from("vendor_reviews")
        .select("rating")
        .eq("seller_id", sellerId)
        .eq("moderation_status", "approved")
        .eq("is_removed", false),
      this.supabase
        .from("product_reviews")
        .select("rating, products!inner(seller_id)")
        .eq("products.seller_id", sellerId)
        .eq("moderation_status", "approved")
        .eq("is_removed", false),
    ]);

    const allRatings = [
      ...(vendorRevRes.data || []).map((r) => Number(r.rating)),
      ...(prodRevRes.data || []).map((r) => Number(r.rating)),
    ];

    const avgRating =
      allRatings.length > 0
        ? allRatings.reduce((sum, r) => sum + r, 0) / allRatings.length
        : 0;

    // Calculate revenue growth %
    let revenueGrowthPercentage: number | null = null;
    if (previousStart && previousEnd) {
      const { data: prevOrders } = await this.supabase
        .from("orders")
        .select("total_price, status")
        .eq("seller_id", sellerId)
        .gte("created_at", previousStart.toISOString())
        .lte("created_at", previousEnd.toISOString());

      const prevDelivered = (prevOrders || []).filter(
        (o) => validRevenueStatuses.includes(o.status)
      );
      const prevRevenue = prevDelivered.reduce(
        (sum, o) => sum + Number(o.total_price),
        0
      );

      revenueGrowthPercentage =
        prevRevenue === 0
          ? totalRevenue > 0
            ? 100
            : 0
          : ((totalRevenue - prevRevenue) / prevRevenue) * 100;
    }

    const payload: DashboardData = {
      key_metrics: {
        totalRevenue,
        totalOrders,
        aov,
        avgRating,
        revenueGrowthPercentage,
      },
      sections: {},
    };

    // Populate revenue analytics
    if (sections.includes("revenue")) {
      const { data: items } = await this.supabase
        .from("order_items")
        .select(`
          quantity,
          unit_price,
          products!inner (
            id,
            title,
            category
          ),
          orders!inner (
            seller_id,
            status,
            created_at
          )
        `)
        .eq("orders.seller_id", sellerId)
        .in("orders.status", validRevenueStatuses)
        .gte("orders.created_at", currentStart.toISOString())
        .lte("orders.created_at", currentEnd.toISOString());

      const itemsList = items || [];

      // Category breakdown
      const categoryMap = new Map<string, number>();
      itemsList.forEach((item) => {
        const prod = Array.isArray(item.products) ? item.products[0] : item.products;
        const cat = prod?.category || "Uncategorized";
        const rev = Number(item.quantity) * Number(item.unit_price);
        categoryMap.set(cat, (categoryMap.get(cat) || 0) + rev);
      });
      const revenueByCategory = Array.from(categoryMap.entries()).map(
        ([category, revenue]) => ({ category, revenue })
      );

      // Product breakdown
      const productMap = new Map<string, { title: string; revenue: number }>();
      itemsList.forEach((item) => {
        const prod = Array.isArray(item.products) ? item.products[0] : item.products;
        if (!prod) return;
        const rev = Number(item.quantity) * Number(item.unit_price);
        const existing = productMap.get(prod.id) || {
          title: prod.title,
          revenue: 0,
        };
        productMap.set(prod.id, {
          title: prod.title,
          revenue: existing.revenue + rev,
        });
      });
      const revenueByProduct = Array.from(productMap.entries())
        .map(([productId, { title, revenue }]) => ({
          productId,
          title,
          revenue,
        }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10);

      // Price range breakdown
      const ranges = [
        { min: 0, max: 500, range: "Under ₹500", count: 0, revenue: 0 },
        { min: 500, max: 1500, range: "₹500 - ₹1500", count: 0, revenue: 0 },
        { min: 1500, max: 5000, range: "₹1500 - ₹5000", count: 0, revenue: 0 },
        { min: 5000, max: Infinity, range: "₹5000+", count: 0, revenue: 0 },
      ];

      itemsList.forEach((item) => {
        const rev = Number(item.quantity) * Number(item.unit_price);
        const itemPrice = Number(item.unit_price);
        const match = ranges.find((r) => itemPrice >= r.min && itemPrice < r.max);
        if (match) {
          match.count += Number(item.quantity);
          match.revenue += rev;
        }
      });
      const revenueByPriceRange = ranges.map(({ range, count, revenue }) => ({
        range,
        count,
        revenue,
      }));

      // Generate daily/weekly series chronologically
      const dailySeriesMap = new Map<string, number>();
      const isDaily = period === "7d" || period === "30d";
      const daysCount = period === "7d" ? 7 : period === "30d" ? 30 : period === "90d" ? 90 : 365;

      if (isDaily) {
        for (let i = daysCount - 1; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const dateStr = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
          dailySeriesMap.set(dateStr, 0);
        }
      } else {
        const weeksCount = period === "90d" ? 13 : 52;
        for (let i = weeksCount - 1; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i * 7);
          const day = d.getDay();
          const diff = d.getDate() - day;
          const sunday = new Date(d.setDate(diff));
          const dateStr = `Week of ${sunday.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
          dailySeriesMap.set(dateStr, 0);
        }
      }

      if (itemsList.length > 0) {
        itemsList.forEach((item) => {
          const ord = Array.isArray(item.orders) ? item.orders[0] : item.orders;
          const orderDate = new Date(ord?.created_at || Date.now());
          const itemRevenue = Number(item.quantity) * Number(item.unit_price);
          
          if (isDaily) {
            const dateStr = orderDate.toLocaleDateString("en-US", { month: "short", day: "numeric" });
            if (dailySeriesMap.has(dateStr)) {
              dailySeriesMap.set(dateStr, dailySeriesMap.get(dateStr)! + itemRevenue);
            }
          } else {
            const day = orderDate.getDay();
            const diff = orderDate.getDate() - day;
            const sunday = new Date(orderDate.setDate(diff));
            const dateStr = `Week of ${sunday.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
            if (dailySeriesMap.has(dateStr)) {
              dailySeriesMap.set(dateStr, dailySeriesMap.get(dateStr)! + itemRevenue);
            }
          }
        });
      } else {
        deliveredOrders.forEach((ord) => {
          const orderDate = new Date(ord.created_at);
          const orderRev = Number(ord.total_price);
          if (isDaily) {
            const dateStr = orderDate.toLocaleDateString("en-US", { month: "short", day: "numeric" });
            if (dailySeriesMap.has(dateStr)) {
              dailySeriesMap.set(dateStr, dailySeriesMap.get(dateStr)! + orderRev);
            }
          } else {
            const day = orderDate.getDay();
            const diff = orderDate.getDate() - day;
            const sunday = new Date(orderDate.setDate(diff));
            const dateStr = `Week of ${sunday.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
            if (dailySeriesMap.has(dateStr)) {
              dailySeriesMap.set(dateStr, dailySeriesMap.get(dateStr)! + orderRev);
            }
          }
        });
      }

      const dailySeries = Array.from(dailySeriesMap.entries()).map(([date, revenue]) => ({
        date,
        revenue,
      }));

      payload.sections.revenue = {
        totalRevenue,
        growthPercentage: revenueGrowthPercentage,
        revenueByProduct,
        revenueByCategory,
        revenueByPriceRange,
        dailySeries,
      };
    }

    // Populate order analytics
    if (sections.includes("orders")) {
      const statusMap = new Map<string, number>();
      ordersList.forEach((o) => {
        statusMap.set(o.status, (statusMap.get(o.status) || 0) + 1);
      });
      const ordersByStatus = Array.from(statusMap.entries()).map(
        ([status, count]) => ({ status, count })
      );

      const cancelledCount = ordersList.filter(
        (o) => o.status === "cancelled"
      ).length;
      const cancellationRate = totalOrders > 0 ? cancelledCount / totalOrders : 0;

      // cancellationRateGrowth calculation:
      let previousCancellationRate = 0;
      if (previousStart && previousEnd) {
        const { data: prevOrders } = await this.supabase
          .from("orders")
          .select("status")
          .eq("seller_id", sellerId)
          .gte("created_at", previousStart.toISOString())
          .lte("created_at", previousEnd.toISOString());

        const prevList = prevOrders || [];
        const prevTotal = prevList.length;
        const prevCancelled = prevList.filter((o) => o.status === "cancelled").length;
        previousCancellationRate = prevTotal > 0 ? prevCancelled / prevTotal : 0;
      }
      
      const cancellationRateGrowth = (previousStart && previousEnd)
        ? (cancellationRate - previousCancellationRate) * 100 // Difference in percentage points
        : null;

      // Order type breakdown (Direct vs Custom)
      const orderIds = ordersList.map((o) => o.id);
      let directCount = 0;
      let directRevenue = 0;
      let customCount = 0;
      let customRevenue = 0;

      if (orderIds.length > 0) {
        const { data: orderItemsData } = await this.supabase
          .from("order_items")
          .select(`
            quantity,
            unit_price,
            products!inner (
              product_type
            )
          `)
          .in("order_id", orderIds);

        (orderItemsData || []).forEach((item) => {
          const prod = Array.isArray(item.products) ? item.products[0] : item.products;
          const type = prod?.product_type || "direct";
          const rev = Number(item.quantity) * Number(item.unit_price);
          if (type === "direct") {
            directCount += Number(item.quantity);
            directRevenue += rev;
          } else {
            customCount += Number(item.quantity);
            customRevenue += rev;
          }
        });
      }

      const orderTypeBreakdown = {
        directCount,
        directRevenue,
        customCount,
        customRevenue,
      };

      payload.sections.orders = {
        totalOrders,
        ordersByStatus,
        aov,
        cancellationRate,
        cancelledCount,
        cancellationRateGrowth,
        orderTypeBreakdown,
      };
    }

    // Populate product performance
    if (sections.includes("products")) {
      const { data: allItems } = await this.supabase
        .from("order_items")
        .select("quantity, unit_price, products!inner(id, title)")
        .eq("products.seller_id", sellerId)
        .gte("created_at", currentStart.toISOString())
        .lte("created_at", currentEnd.toISOString());

      const allItemsList = allItems || [];

      // Best selling by quantity
      const qtyMap = new Map<string, { title: string; quantity: number }>();
      allItemsList.forEach((item) => {
        const prod = Array.isArray(item.products) ? item.products[0] : item.products;
        if (!prod) return;
        const existing = qtyMap.get(prod.id) || { title: prod.title, quantity: 0 };
        qtyMap.set(prod.id, {
          title: prod.title,
          quantity: existing.quantity + Number(item.quantity),
        });
      });
      const bestSelling = Array.from(qtyMap.entries())
        .map(([productId, { title, quantity }]) => ({
          productId,
          title,
          quantity,
        }))
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 10);

      // Top revenue
      const revMap = new Map<string, { title: string; revenue: number }>();
      allItemsList.forEach((item) => {
        const prod = Array.isArray(item.products) ? item.products[0] : item.products;
        if (!prod) return;
        const rev = Number(item.quantity) * Number(item.unit_price);
        const existing = revMap.get(prod.id) || { title: prod.title, revenue: 0 };
        revMap.set(prod.id, {
          title: prod.title,
          revenue: existing.revenue + rev,
        });
      });
      const topRevenue = Array.from(revMap.entries())
        .map(([productId, { title, revenue }]) => ({
          productId,
          title,
          revenue,
        }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10);

      // Low conversion from Materialized View (views >= 10, conversion < 15%, sorted by views desc)
      const { data: mvData } = await this.supabase
        .from("mv_seller_product_metrics")
        .select("*")
        .eq("seller_id", sellerId);

      const lowConversion = (mvData || [])
        .map((row) => {
          const views = Number(row.total_views);
          const sales = Number(row.total_quantity_sold);
          const conversionRate = views > 0 ? sales / views : 0;
          return {
            productId: row.product_id,
            title: row.title,
            views,
            sales,
            conversionRate,
          };
        })
        .filter((p) => p.views >= 10 && p.conversionRate < 0.15)
        .sort((a, b) => b.views - a.views)
        .slice(0, 5);

      // Out of stock frequency
      const { data: variants } = await this.supabase
        .from("product_variants")
        .select("stock_status, products!inner(seller_id)")
        .eq("products.seller_id", sellerId);

      const totalVariants = variants?.length || 0;
      const outOfStockVariants =
        variants?.filter((v) => v.stock_status === "out_of_stock").length || 0;
      const percentage =
        totalVariants > 0 ? (outOfStockVariants / totalVariants) * 100 : 0;

      // Stock-out impact: query out-of-stock products, find their view count, estimate lost revenue
      const { data: outOfStockProducts } = await this.supabase
        .from("products")
        .select(`
          id,
          title,
          price,
          product_variants!inner (
            stock_status
          )
        `)
        .eq("seller_id", sellerId)
        .eq("product_variants.stock_status", "out_of_stock");

      const uniqueOutProducts = new Map<string, { title: string; price: number }>();
      (outOfStockProducts || []).forEach((p) => {
        uniqueOutProducts.set(p.id, { title: p.title, price: Number(p.price) });
      });

      const stockOutImpact: StockOutImpactProduct[] = [];
      const outProductIds = Array.from(uniqueOutProducts.keys());

      if (outProductIds.length > 0) {
        const { data: viewsData } = await this.supabase
          .from("product_views")
          .select("product_id")
          .in("product_id", outProductIds)
          .gte("created_at", currentStart.toISOString())
          .lte("created_at", currentEnd.toISOString());

        const viewCounts = new Map<string, number>();
        (viewsData || []).forEach((v) => {
          viewCounts.set(v.product_id, (viewCounts.get(v.product_id) || 0) + 1);
        });

        // Store overall conversion rate for lost revenue estimate
        const { data: sellerProductIds } = await this.supabase
          .from("products")
          .select("id")
          .eq("seller_id", sellerId);

        const sProductIds = (sellerProductIds || []).map((p) => p.id);
        let storeConversionRate = 0.02; // default 2%

        if (sProductIds.length > 0) {
          const { count: totalViewsCount } = await this.supabase
            .from("product_views")
            .select("id", { count: "exact", head: true })
            .in("product_id", sProductIds)
            .gte("created_at", currentStart.toISOString())
            .lte("created_at", currentEnd.toISOString());

          const totalViews = totalViewsCount || 0;
          if (totalViews > 0) {
            storeConversionRate = totalOrders / totalViews;
            if (storeConversionRate > 1) storeConversionRate = 0.02;
          }
        }

        uniqueOutProducts.forEach((info, prodId) => {
          const views = viewCounts.get(prodId) || 0;
          if (views > 0) {
            const lostRevenueEstimate = views * storeConversionRate * info.price;
            stockOutImpact.push({
              productId: prodId,
              title: info.title,
              views,
              price: info.price,
              lostRevenueEstimate,
            });
          }
        });

        stockOutImpact.sort((a, b) => b.lostRevenueEstimate - a.lostRevenueEstimate);
      }

      payload.sections.products = {
        bestSelling,
        topRevenue,
        lowConversion,
        outOfStockFrequency: {
          totalVariants,
          outOfStockVariants,
          percentage,
        },
        stockOutImpact,
      };
    }

    // Populate customer analytics
    if (sections.includes("customers")) {
      const buyerIds = Array.from(new Set(ordersList.map((o) => o.buyer_id)));

      let newCustomers = 0;
      let returningCustomers = 0;

      const repeatBuyerIds = new Set<string>();

      if (buyerIds.length > 0) {
        const { data: pastOrders } = await this.supabase
          .from("orders")
          .select("buyer_id")
          .eq("seller_id", sellerId)
          .in("buyer_id", buyerIds)
          .lt("created_at", currentStart.toISOString());

        const pastBuyerIds = new Set((pastOrders || []).map((o) => o.buyer_id));
        buyerIds.forEach((id) => {
          if (pastBuyerIds.has(id)) {
            returningCustomers++;
            repeatBuyerIds.add(id);
          } else {
            newCustomers++;
          }
        });
      }

      const buyerCounts = new Map<string, number>();
      ordersList.forEach((o) => {
        buyerCounts.set(o.buyer_id, (buyerCounts.get(o.buyer_id) || 0) + 1);
      });
      const repeatBuyersCount = Array.from(buyerCounts.values()).filter(
        (c) => c >= 2
      ).length;

      buyerCounts.forEach((count, bId) => {
        if (count >= 2) {
          repeatBuyerIds.add(bId);
        }
      });

      const repeatPurchaseRate =
        buyerIds.length > 0 ? (repeatBuyersCount / buyerIds.length) * 100 : 0;

      // Repeat customer revenue share percentage
      const repeatDeliveredOrders = deliveredOrders.filter((o) => repeatBuyerIds.has(o.buyer_id));
      const repeatRevenue = repeatDeliveredOrders.reduce((sum, o) => sum + Number(o.total_price), 0);
      const repeatRevenueSharePercentage = totalRevenue > 0 ? (repeatRevenue / totalRevenue) * 100 : 0;

      const { data: spendData } = await this.supabase
        .from("orders")
        .select("buyer_id, total_price, profiles(full_name)")
        .eq("seller_id", sellerId)
        .in("status", ["paid", "processing", "shipped", "delivered", "completed"]);

      const buyerSpendMap = new Map<
        string,
        { name: string; totalSpent: number }
      >();
      (spendData || []).forEach((o) => {
        const prof = Array.isArray(o.profiles) ? o.profiles[0] : o.profiles;
        const buyerName = prof?.full_name || "Unknown Buyer";
        const existing = buyerSpendMap.get(o.buyer_id) || {
          name: buyerName,
          totalSpent: 0,
        };
        buyerSpendMap.set(o.buyer_id, {
          name: buyerName,
          totalSpent: existing.totalSpent + Number(o.total_price),
        });
      });
      const topSpenders = Array.from(buyerSpendMap.entries())
        .map(([buyerId, { name, totalSpent }]) => ({
          buyerId,
          name,
          totalSpent,
        }))
        .sort((a, b) => b.totalSpent - a.totalSpent)
        .slice(0, 10);

      payload.sections.customers = {
        uniqueBuyers: buyerIds.length,
        newCustomers,
        returningCustomers,
        repeatPurchaseRate,
        customerLifetimeValue: topSpenders,
        topSpenders,
        repeatRevenueSharePercentage,
      };
    }

        // Populate review analytics with profiles and last 3 reviews joined
    if (sections.includes("reviews")) {
      const { data: reviews } = await this.supabase
        .from("vendor_reviews")
        .select(`
          id,
          rating,
          sentiment,
          comment,
          created_at,
          buyer_id,
          profiles (
            full_name
          )
        `)
        .eq("seller_id", sellerId)
        .eq("moderation_status", "approved")
        .eq("is_removed", false);

      const revList = reviews || [];
      const totalReviews = revList.length;

      const starDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      revList.forEach((r) => {
        const star = r.rating;
        if (star >= 1 && star <= 5) {
          starDistribution[star as keyof typeof starDistribution]++;
        }
      });

      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const recentReviewsList = revList.filter(
        (r) => new Date(r.created_at) >= thirtyDaysAgo
      );
      const recentSentiment = { positive: 0, neutral: 0, negative: 0 };
      recentReviewsList.forEach((r) => {
        if (r.sentiment === "positive") recentSentiment.positive++;
        else if (r.sentiment === "neutral") recentSentiment.neutral++;
        else if (r.sentiment === "negative") recentSentiment.negative++;
      });

      const recentReviews = [...revList]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 3)
        .map((r) => {
          const prof = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
          return {
            id: r.id,
            rating: r.rating,
            comment: r.comment || "",
            createdAt: new Date(r.created_at).toLocaleDateString(),
            buyerName: prof?.full_name || "Anonymous Buyer"
          };
        });

      payload.sections.reviews = {
        avgRating,
        totalReviews,
        starDistribution,
        recentSentiment,
        recentReviews,
      };
    }

    // Populate competitor benchmarking
    if (sections.includes("benchmarking")) {
      payload.sections.benchmarking = await this.getCompetitorBenchmark(
        sellerId
      );
    }

    // Fetch weekly insight if available
    payload.insight = await this.getWeeklyInsight(sellerId);

    return payload;
  }

  async logProductView(productId: string, buyerId: string | null): Promise<void> {
    const { error } = await this.supabase.from("product_views").insert({
      product_id: productId,
      buyer_id: buyerId,
    });
    if (error) {
      console.error(`Failed to log product view: ${error.message}`);
    }
  }

  async getCompetitorBenchmark(sellerId: string): Promise<CompetitorBenchmark> {
    // 1. Seller AOV & Cancellation Rate
    const { data: sellerOrders } = await this.supabase
      .from("orders")
      .select("total_price, status")
      .eq("seller_id", sellerId);

    const sOrders = sellerOrders || [];
    const sNonCancelled = sOrders.filter((o) => o.status !== "cancelled");
    const sellerAov =
      sNonCancelled.length > 0
        ? sNonCancelled.reduce((sum, o) => sum + Number(o.total_price), 0) /
          sNonCancelled.length
        : 0;

    const sCancelledCount = sOrders.filter((o) => o.status === "cancelled").length;
    const sellerCancellationRate =
      sOrders.length > 0 ? sCancelledCount / sOrders.length : 0;

    // 2. Seller Avg Rating
    const { data: sellerReviews } = await this.supabase
      .from("vendor_reviews")
      .select("rating")
      .eq("seller_id", sellerId)
      .eq("moderation_status", "approved")
      .eq("is_removed", false);

    const sellerAvgRating =
      sellerReviews && sellerReviews.length > 0
        ? sellerReviews.reduce((sum, r) => sum + r.rating, 0) /
          sellerReviews.length
        : 0;

    // 3. Platform aggregates (can be optimized / cached in production)
    const { data: platformOrders } = await this.supabase
      .from("orders")
      .select("total_price, status");

    const pOrders = platformOrders || [];
    const pNonCancelled = pOrders.filter((o) => o.status !== "cancelled");
    const platformAov =
      pNonCancelled.length > 0
        ? pNonCancelled.reduce((sum, o) => sum + Number(o.total_price), 0) /
          pNonCancelled.length
        : 0;

    const pCancelledCount = pOrders.filter((o) => o.status === "cancelled").length;
    const platformCancellationRate =
      pOrders.length > 0 ? pCancelledCount / pOrders.length : 0;

    const { data: platformReviews } = await this.supabase
      .from("vendor_reviews")
      .select("rating")
      .eq("moderation_status", "approved")
      .eq("is_removed", false);

    const pReviews = platformReviews || [];
    const platformAvgRating =
      pReviews.length > 0
        ? pReviews.reduce((sum, r) => sum + r.rating, 0) / pReviews.length
        : 0;

    return {
      sellerAov,
      platformAov,
      sellerAvgRating,
      platformAvgRating,
      sellerCancellationRate,
      platformCancellationRate,
    };
  }

  async saveWeeklyInsight(sellerId: string, insight: string): Promise<void> {
    const { error } = await this.supabase.from("seller_insights").insert({
      seller_id: sellerId,
      insight,
    });
    if (error) {
      throw new Error(`Failed to save seller insight: ${error.message}`);
    }
  }

  async getWeeklyInsight(sellerId: string): Promise<string | null> {
    const { data, error } = await this.supabase
      .from("seller_insights")
      .select("insight")
      .eq("seller_id", sellerId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;
    return data.insight;
  }

  async batchUpdateReviewSentiments(): Promise<void> {
    // Dummy implementation for DB repository — the actual processing is triggered via Edge functions daily
    // which calls Claude API for reviews that have sentiment = null
  }
}
