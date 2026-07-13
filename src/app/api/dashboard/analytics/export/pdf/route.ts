import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseAnalyticsRepository } from "@/infrastructure/analytics/supabase/supabase-analytics-repository";
import { GetDashboardAnalytics } from "@/application/analytics/use-cases/GetDashboardAnalytics";
import { checkRateLimit } from "@/infrastructure/chat/rate-limit";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export async function GET(request: Request) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();
  const { searchParams } = new URL(request.url);

  try {
    // 1. Authenticate user
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to export PDF report." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    // 2. Authorize role as seller
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, full_name")
      .eq("id", user.id)
      .single();

    if (!profile || profile.role !== "seller") {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Only sellers can export dashboard PDF reports." } },
        { status: 403, headers: { "X-Request-ID": requestId } }
      );
    }

    const { data: storeProfile } = await supabase
      .from("seller_profiles")
      .select("store_name")
      .eq("id", user.id)
      .maybeSingle();

    const storeName = storeProfile?.store_name || profile.full_name || "Artisan Store";

    // 3. Enforce Rate Limiting (3 exports/hour)
    const rateCheck = await checkRateLimit(user.id, "dashboard-analytics-pdf", [
      { window: "1h", limit: 3 }
    ]);

    if (!rateCheck.success) {
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMIT_EXCEEDED",
            message: "Too many PDF export requests. Maximum is 3 exports per hour."
          }
        },
        { status: 429, headers: { "X-Request-ID": requestId } }
      );
    }

    // 4. Parse search parameters
    const period = searchParams.get("period") || "30d";

    if (!["7d", "30d", "90d", "all"].includes(period)) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid period parameter." } },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }

    // 5. Fetch all sections
    const repository = new SupabaseAnalyticsRepository(supabase);
    const useCase = new GetDashboardAnalytics(repository);
    const data = await useCase.execute(user.id, period, [
      "revenue",
      "orders",
      "products",
      "customers",
      "reviews"
    ]);

    // 6. Generate PDF via pdf-lib
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    let page = pdfDoc.addPage([595.27, 841.89]); // A4 dimensions
    let y = 800;

    const addText = (text: string, x: number, size = 10, isBold = false, color = rgb(0.1, 0.1, 0.1)) => {
      if (y < 60) {
        page = pdfDoc.addPage([595.27, 841.89]);
        y = 800;
      }
      page.drawText(text, {
        x,
        y,
        size,
        font: isBold ? boldFont : font,
        color
      });
    };

    const drawLine = (color = rgb(0.8, 0.8, 0.8), thickness = 1) => {
      if (y < 40) {
        page = pdfDoc.addPage([595.27, 841.89]);
        y = 800;
      }
      page.drawLine({
        start: { x: 40, y },
        end: { x: 555.27, y },
        thickness,
        color
      });
      y -= 15;
    };

    // Header
    addText("TINTED — INDIA'S HANDMADE ARTISAN MARKETPLACE", 40, 9, true, rgb(0.3, 0.3, 0.3));
    y -= 20;
    addText("Seller Performance Analytics Report", 40, 20, true, rgb(0.18, 0.24, 0.35));
    y -= 15;
    addText(`Store: ${storeName}  |  Period: ${period.toUpperCase()}  |  Generated: ${new Date().toLocaleDateString()}`, 40, 10, false, rgb(0.4, 0.4, 0.4));
    y -= 15;
    drawLine(rgb(0.2, 0.2, 0.2), 2);
    y -= 10;

    // Key Metrics Section
    addText("BUSINESS OVERVIEW", 40, 12, true, rgb(0.2, 0.2, 0.8));
    y -= 20;

    const metrics = data.key_metrics;
    addText(`Total Revenue: INR ${metrics.totalRevenue.toFixed(2)}`, 50, 10, true);
    addText(`Revenue Growth: ${metrics.revenueGrowthPercentage !== null ? metrics.revenueGrowthPercentage.toFixed(2) + "%" : "N/A"}`, 300, 10, true);
    y -= 15;
    addText(`Total Orders: ${metrics.totalOrders}`, 50, 10);
    addText(`Average Order Value: INR ${metrics.aov.toFixed(2)}`, 300, 10);
    y -= 15;
    addText(`Average Store Rating: ${metrics.avgRating.toFixed(2)} / 5.00`, 50, 10);
    y -= 25;
    drawLine();

    // AI Insight if available
    if (data.insight) {
      addText("WEEKLY BUSINESS INSIGHT (AI GENERATED)", 40, 11, true, rgb(0.5, 0.2, 0.5));
      y -= 18;
      // Draw wrapped insight text (simple manual wrapping for 2 sentences)
      const words = data.insight.split(" ");
      let line = "";
      words.forEach((word) => {
        if (line.length + word.length > 90) {
          addText(line, 50, 10, false, rgb(0.4, 0.1, 0.4));
          y -= 15;
          line = "";
        }
        line += word + " ";
      });
      if (line.trim().length > 0) {
        addText(line, 50, 10, false, rgb(0.4, 0.1, 0.4));
        y -= 15;
      }
      y -= 15;
      drawLine();
    }

    // Revenue Section Breakdown
    if (data.sections.revenue) {
      addText("REVENUE BREAKDOWN BY CATEGORY", 40, 12, true, rgb(0.2, 0.2, 0.8));
      y -= 20;
      data.sections.revenue.revenueByCategory.slice(0, 5).forEach((c) => {
        addText(`Category: ${c.category}`, 50, 10);
        addText(`Revenue: INR ${c.revenue.toFixed(2)}`, 300, 10);
        y -= 15;
      });
      y -= 10;
      drawLine();
    }

    // Product Section Breakdown
    if (data.sections.products) {
      addText("TOP PRODUCTS PERFORMANCE (BY SALES)", 40, 12, true, rgb(0.2, 0.2, 0.8));
      y -= 20;
      addText("Product Title", 50, 10, true);
      addText("Qty Sold", 350, 10, true);
      addText("Revenue", 450, 10, true);
      y -= 15;
      
      const bestSellers = data.sections.products.bestSelling.slice(0, 5);
      const topRevenueMap = new Map(data.sections.products.topRevenue.map(p => [p.productId, p.revenue]));
      
      bestSellers.forEach((p) => {
        const title = p.title.length > 40 ? p.title.slice(0, 37) + "..." : p.title;
        const revenue = topRevenueMap.get(p.productId) || 0;
        addText(title, 50, 10);
        addText(p.quantity.toString(), 350, 10);
        addText(`INR ${revenue.toFixed(2)}`, 450, 10);
        y -= 15;
      });
      y -= 10;
      drawLine();
    }

    // Customer & Reviews Summary
    if (data.sections.customers) {
      addText("CUSTOMER RETENTION & LOYALTY", 40, 12, true, rgb(0.2, 0.2, 0.8));
      y -= 20;
      const c = data.sections.customers;
      addText(`Unique Buyers: ${c.uniqueBuyers}`, 50, 10);
      addText(`Repeat Purchase Rate: ${c.repeatPurchaseRate.toFixed(2)}%`, 300, 10);
      y -= 15;
      addText(`New Customers: ${c.newCustomers}`, 50, 10);
      addText(`Returning Customers: ${c.returningCustomers}`, 300, 10);
      y -= 25;
      drawLine();
    }

    const pdfBytes = await pdfDoc.save();

    return new Response(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="dashboard_analytics_${period}.pdf"`,
        "X-Request-ID": requestId,
      },
    });
  } catch (error: any) {
    console.error("[API Dashboard Analytics Export PDF GET] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to export PDF report." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
