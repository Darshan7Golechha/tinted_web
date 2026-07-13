import { NextResponse } from "next/server";
import { checkAdminAuth } from "../auth-helper";

export async function GET(request: Request) {
  const auth = await checkAdminAuth(request);
  if (auth.errorResponse) return auth.errorResponse;

  const { supabase } = auth;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  try {
    // 1. Today's orders
    const { count: todayOrders } = await supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .gte("created_at", todayStart.toISOString());

    // 2. Active sellers count
    const { count: activeSellers } = await supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "seller")
      .eq("is_active", true);

    // 3. GMV (total delivered + completed + processing + paid orders)
    const { data: gmvData } = await supabase
      .from("orders")
      .select("total_price")
      .in("status", ["paid", "processing", "shipped", "delivered", "completed"]);
    const gmv = (gmvData || []).reduce((sum, o) => sum + Number(o.total_price), 0);

    // 4. Open disputes
    const { count: openDisputes } = await supabase
      .from("disputes")
      .select("id", { count: "exact", head: true })
      .eq("status", "open");

    // 5. Pending KYC
    const { count: pendingKYC } = await supabase
      .from("seller_profiles")
      .select("id", { count: "exact", head: true })
      .eq("kyc_status", "submitted");

    // 6. Pending corporate verifications
    const { count: pendingCorporate } = await supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "corporate")
      .eq("verification_status", "pending");

    // 7. Revenue & Orders Trend (Last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const { data: trendOrders } = await supabase
      .from("orders")
      .select("created_at, total_price")
      .gte("created_at", thirtyDaysAgo.toISOString())
      .in("status", ["paid", "processing", "shipped", "delivered", "completed"])
      .order("created_at", { ascending: true });

    // Bucket trends by day
    const trendMap = new Map<string, { date: string; revenue: number; count: number }>();
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      trendMap.set(dateStr, { date: dateStr, revenue: 0, count: 0 });
    }

    (trendOrders || []).forEach((o) => {
      const dateStr = new Date(o.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
      if (trendMap.has(dateStr)) {
        const val = trendMap.get(dateStr)!;
        val.revenue += Number(o.total_price);
        val.count += 1;
        trendMap.set(dateStr, val);
      }
    });
    const trendSeries = Array.from(trendMap.values());

    // 8. Category Breakdown
    const { data: itemsData } = await supabase
      .from("order_items")
      .select("quantity, unit_price, products!inner(category)")
      .order("created_at", { ascending: false });

    const categoryMap = new Map<string, number>();
    (itemsData || []).forEach((item) => {
      const cat = (item.products as any)?.category || "Other";
      const rev = Number(item.quantity) * Number(item.unit_price);
      categoryMap.set(cat, (categoryMap.get(cat) || 0) + rev);
    });

    const categoryBreakdown = Array.from(categoryMap.entries()).map(([category, revenue]) => ({
      category,
      revenue,
    }));

    return NextResponse.json({
      data: {
        metrics: {
          todayOrders: todayOrders || 0,
          activeSellers: activeSellers || 0,
          gmv,
          openDisputes: openDisputes || 0,
          pendingKYC: pendingKYC || 0,
          pendingCorporate: pendingCorporate || 0,
        },
        trends: trendSeries,
        categories: categoryBreakdown,
      },
    }, { status: 200 });
  } catch (error: any) {
    console.error("[API Admin Dashboard GET] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to compile dashboard metrics." } },
      { status: 500 }
    );
  }
}
