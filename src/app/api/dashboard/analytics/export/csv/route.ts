import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseAnalyticsRepository } from "@/infrastructure/analytics/supabase/supabase-analytics-repository";
import { GetDashboardAnalytics } from "@/application/analytics/use-cases/GetDashboardAnalytics";
import { checkRateLimit } from "@/infrastructure/chat/rate-limit";

export async function GET(request: Request) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();
  const { searchParams } = new URL(request.url);

  try {
    // 1. Authenticate user
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to export analytics." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    // 2. Authorize role as seller
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!profile || profile.role !== "seller") {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Only sellers can export dashboard analytics." } },
        { status: 403, headers: { "X-Request-ID": requestId } }
      );
    }

    // 3. Enforce Rate Limiting (5 exports/hour)
    const rateCheck = await checkRateLimit(user.id, "dashboard-analytics-csv", [
      { window: "1h", limit: 5 }
    ]);

    if (!rateCheck.success) {
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMIT_EXCEEDED",
            message: "Too many export requests. Maximum is 5 exports per hour."
          }
        },
        { status: 429, headers: { "X-Request-ID": requestId } }
      );
    }

    // 4. Parse search parameters
    const period = searchParams.get("period") || "30d";
    const section = searchParams.get("section") || "revenue";

    if (!["7d", "30d", "90d", "all"].includes(period)) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid period parameter." } },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }

    const allowedSections = ["revenue", "orders", "products", "customers", "reviews"];
    if (!allowedSections.includes(section)) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid section parameter." } },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }

    // 5. Execute use case to get details
    const repository = new SupabaseAnalyticsRepository(supabase);
    const useCase = new GetDashboardAnalytics(repository);
    const data = await useCase.execute(user.id, period, [section]);

    // 6. Generate CSV Content
    let csvContent = "";

    if (section === "revenue" && data.sections.revenue) {
      const rev = data.sections.revenue;
      csvContent += "REVENUE SUMMARY\n";
      csvContent += `Total Revenue (INR),${rev.totalRevenue}\n`;
      csvContent += `Revenue Growth (%),${rev.growthPercentage !== null ? rev.growthPercentage.toFixed(2) + "%" : "N/A"}\n\n`;

      csvContent += "REVENUE BY CATEGORY\n";
      csvContent += "Category,Revenue (INR)\n";
      rev.revenueByCategory.forEach((c) => {
        csvContent += `"${c.category}",${c.revenue}\n`;
      });
      csvContent += "\n";

      csvContent += "REVENUE BY PRODUCT (TOP 10)\n";
      csvContent += "Product ID,Product Title,Revenue (INR)\n";
      rev.revenueByProduct.forEach((p) => {
        csvContent += `"${p.productId}","${p.title.replace(/"/g, '""')}",${p.revenue}\n`;
      });
      csvContent += "\n";

      csvContent += "REVENUE BY PRICE RANGE\n";
      csvContent += "Price Range,Units Sold,Revenue (INR)\n";
      rev.revenueByPriceRange.forEach((r) => {
        csvContent += `"${r.range}",${r.count},${r.revenue}\n`;
      });
    } else if (section === "orders" && data.sections.orders) {
      const ord = data.sections.orders;
      csvContent += "ORDERS SUMMARY\n";
      csvContent += `Total Orders Count,${ord.totalOrders}\n`;
      csvContent += `Average Order Value (INR),${ord.aov.toFixed(2)}\n`;
      csvContent += `Cancellation Rate (%),${(ord.cancellationRate * 100).toFixed(2)}%\n\n`;

      csvContent += "ORDERS BY STATUS\n";
      csvContent += "Status,Count\n";
      ord.ordersByStatus.forEach((s) => {
        csvContent += `"${s.status}",${s.count}\n`;
      });
    } else if (section === "products" && data.sections.products) {
      const prod = data.sections.products;
      csvContent += "BEST SELLING PRODUCTS (TOP 10)\n";
      csvContent += "Product ID,Product Title,Quantity Sold\n";
      prod.bestSelling.forEach((p) => {
        csvContent += `"${p.productId}","${p.title.replace(/"/g, '""')}",${p.quantity}\n`;
      });
      csvContent += "\n";

      csvContent += "TOP REVENUE GENERATING PRODUCTS (TOP 10)\n";
      csvContent += "Product ID,Product Title,Revenue (INR)\n";
      prod.topRevenue.forEach((p) => {
        csvContent += `"${p.productId}","${p.title.replace(/"/g, '""')}",${p.revenue}\n`;
      });
      csvContent += "\n";

      csvContent += "LOW CONVERSION RATE PRODUCTS (TOP 5)\n";
      csvContent += "Product ID,Product Title,ViewsCount,QuantitySold,ConversionRate (%)\n";
      prod.lowConversion.forEach((p) => {
        csvContent += `"${p.productId}","${p.title.replace(/"/g, '""')}",${p.views},${p.sales},${(p.conversionRate * 100).toFixed(2)}%\n`;
      });
      csvContent += "\n";

      csvContent += "OUT OF STOCK FREQUENCY\n";
      csvContent += `Total Product Variants,${prod.outOfStockFrequency.totalVariants}\n`;
      csvContent += `Out of Stock Variants,${prod.outOfStockFrequency.outOfStockVariants}\n`;
      csvContent += `Percentage Out of Stock (%),${prod.outOfStockFrequency.percentage.toFixed(2)}%\n`;
    } else if (section === "customers" && data.sections.customers) {
      const cust = data.sections.customers;
      csvContent += "CUSTOMER SUMMARY\n";
      csvContent += `Total Unique Buyers,${cust.uniqueBuyers}\n`;
      csvContent += `New Customers,${cust.newCustomers}\n`;
      csvContent += `Returning Customers,${cust.returningCustomers}\n`;
      csvContent += `Repeat Purchase Rate (%),${cust.repeatPurchaseRate.toFixed(2)}%\n\n`;

      csvContent += "TOP CUSTOMERS BY SPEND\n";
      csvContent += "Buyer ID,Buyer Full Name,Total Spent (INR)\n";
      cust.customerLifetimeValue.forEach((c) => {
        csvContent += `"${c.buyerId}","${c.name.replace(/"/g, '""')}",${c.totalSpent}\n`;
      });
    } else if (section === "reviews" && data.sections.reviews) {
      const rev = data.sections.reviews;
      csvContent += "REVIEWS SUMMARY\n";
      csvContent += `Average Rating,${rev.avgRating.toFixed(2)}\n`;
      csvContent += `Total Reviews Count,${rev.totalReviews}\n\n`;

      csvContent += "STAR RATING DISTRIBUTION\n";
      csvContent += "Star Rating,Review Count\n";
      Object.entries(rev.starDistribution).forEach(([star, count]) => {
        csvContent += `${star} Star,${count}\n`;
      });
      csvContent += "\n";

      csvContent += "RECENT SENTIMENT BREAKDOWN (LAST 30 DAYS)\n";
      csvContent += `Positive Reviews Count,${rev.recentSentiment.positive}\n`;
      csvContent += `Neutral Reviews Count,${rev.recentSentiment.neutral}\n`;
      csvContent += `Negative Reviews Count,${rev.recentSentiment.negative}\n`;
    }

    return new Response(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="dashboard_analytics_${section}_${period}.csv"`,
        "X-Request-ID": requestId,
      },
    });
  } catch (error: any) {
    console.error("[API Dashboard Analytics Export CSV GET] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to export CSV." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
