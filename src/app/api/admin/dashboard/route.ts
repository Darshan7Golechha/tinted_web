import { NextResponse } from "next/server";
import { checkAdminAuth } from "../auth-helper";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await checkAdminAuth(request);
  if (auth.errorResponse) return auth.errorResponse;

  const { supabase } = auth;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  try {
    // 1. Total Orders & Today's Orders
    const { count: totalOrders } = await supabase
      .from("orders")
      .select("id", { count: "exact", head: true });

    const { count: todayOrders } = await supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .gte("created_at", todayStart.toISOString());

    // 2. Active Sellers & User Counts
    const { count: activeSellers } = await supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "seller")
      .eq("is_active", true);

    const { count: totalSellers } = await supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "seller");

    const { count: totalBuyers } = await supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "buyer");

    // 3. Platform GMV (Gross Merchandise Value)
    const { data: gmvData } = await supabase
      .from("orders")
      .select("total_price")
      .in("status", ["paid", "processing", "shipped", "delivered", "completed", "pending", "accepted"]);

    const gmv = (gmvData || []).reduce((sum, o) => sum + Number(o.total_price || 0), 0);

    // 4. Products catalog count
    const { count: totalProducts } = await supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("is_archived", false);

    // 5. Open Disputes
    const { count: openDisputes } = await supabase
      .from("disputes")
      .select("id", { count: "exact", head: true })
      .eq("status", "open");

    // 6. Pending KYC Submissions
    const { count: pendingKYC } = await supabase
      .from("seller_profiles")
      .select("id", { count: "exact", head: true })
      .eq("kyc_status", "submitted");

    // 7. Pending Corporate Verifications
    const { count: pendingCorporate } = await supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "corporate")
      .eq("verification_status", "pending");

    // 8. Outstanding Payouts from Seller Balances
    const { data: balances } = await supabase
      .from("seller_balances")
      .select("pending_payout_paise");

    const outstandingPayouts = (balances || []).reduce(
      (sum, b: any) => sum + Math.max(0, Number(b.pending_payout_paise || 0) / 100),
      0
    );

    // 9. Recent Orders Live Feed (Top 6) - Robust 2-step query to prevent PostgREST relation errors
    const { data: recentOrdersData, error: ordersErr } = await supabase
      .from("orders")
      .select("id, created_at, status, total_price, buyer_id")
      .order("created_at", { ascending: false })
      .limit(6);

    if (ordersErr) {
      console.error("[Dashboard] Error fetching recent orders:", ordersErr);
    }

    const buyerIds = Array.from(new Set((recentOrdersData || []).map((o) => o.buyer_id).filter(Boolean)));
    const buyerMap = new Map<string, { full_name: string; email: string }>();

    if (buyerIds.length > 0) {
      const { data: buyerProfiles } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", buyerIds);

      (buyerProfiles || []).forEach((p) => {
        buyerMap.set(p.id, { full_name: p.full_name || "Customer", email: p.email || "" });
      });
    }

    let recentOrders = (recentOrdersData || []).map((o: any) => {
      const buyer = buyerMap.get(o.buyer_id);
      return {
        id: o.id,
        createdAt: o.created_at,
        status: o.status,
        totalPrice: Number(o.total_price || 0),
        buyerName: buyer?.full_name || "Customer",
        buyerEmail: buyer?.email || "N/A",
      };
    });

    // 10. Recent Audit Logs (Top 6) - Using correct table `admin_audit_log` & `ledger_entries` fallback
    const { data: recentLogsData } = await supabase
      .from("admin_audit_log")
      .select("id, action, target_type, target_id, notes, created_at, admin_id")
      .order("created_at", { ascending: false })
      .limit(6);

    const adminIds = Array.from(new Set((recentLogsData || []).map((l) => l.admin_id).filter(Boolean)));
    const adminMap = new Map<string, string>();

    if (adminIds.length > 0) {
      const { data: adminProfiles } = await supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", adminIds);

      (adminProfiles || []).forEach((p) => {
        adminMap.set(p.id, p.full_name || "System Admin");
      });
    }

    let recentAuditLogs = (recentLogsData || []).map((l: any) => ({
      id: l.id,
      actionType: l.action || "action",
      details: l.notes || `${l.target_type || "Item"} updated`,
      createdAt: l.created_at,
      adminName: adminMap.get(l.admin_id) || "System Admin",
    }));

    // Fallback for audit log if no admin_audit_log entries exist yet: pull from ledger_entries
    if (recentAuditLogs.length === 0) {
      const { data: ledgerLogs } = await supabase
        .from("ledger_entries")
        .select("id, entry_type, description, created_at, amount_paise")
        .order("created_at", { ascending: false })
        .limit(6);

      if (ledgerLogs && ledgerLogs.length > 0) {
        recentAuditLogs = ledgerLogs.map((l: any) => ({
          id: l.id,
          actionType: l.entry_type || "ledger_entry",
          details: l.description || `Ledger entry of ₹${(Math.abs(l.amount_paise || 0) / 100).toFixed(2)}`,
          createdAt: l.created_at,
          adminName: "Financial Ledger",
        }));
      }
    }

    // 11. Revenue & Orders Trend (Last 30 days with fallback to all-time orders & ledger credits)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    let { data: trendOrders } = await supabase
      .from("orders")
      .select("created_at, total_price")
      .gte("created_at", thirtyDaysAgo.toISOString())
      .order("created_at", { ascending: true });

    // Fallback 1: Query all-time orders if last 30 days is empty
    if (!trendOrders || trendOrders.length === 0) {
      const { data: allTimeOrders } = await supabase
        .from("orders")
        .select("created_at, total_price")
        .order("created_at", { ascending: true })
        .limit(100);

      if (allTimeOrders && allTimeOrders.length > 0) {
        trendOrders = allTimeOrders;
      }
    }

    // Fallback 2: Query positive ledger sales entries if orders table is empty
    let ledgerTrendData: any[] = [];
    if (!trendOrders || trendOrders.length === 0) {
      const { data: ledgerRows } = await supabase
        .from("ledger_entries")
        .select("created_at, amount_paise")
        .gt("amount_paise", 0)
        .order("created_at", { ascending: true });

      ledgerTrendData = (ledgerRows || []).map((r) => ({
        created_at: r.created_at,
        total_price: Number(r.amount_paise || 0) / 100,
      }));
    }

    const effectiveTrendOrders = (trendOrders && trendOrders.length > 0) ? trendOrders : ledgerTrendData;

    const trendMap = new Map<string, { date: string; revenue: number; count: number }>();
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      trendMap.set(dateStr, { date: dateStr, revenue: 0, count: 0 });
    }

    (effectiveTrendOrders || []).forEach((o) => {
      const dateStr = new Date(o.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
      if (trendMap.has(dateStr)) {
        const val = trendMap.get(dateStr)!;
        val.revenue += Number(o.total_price || 0);
        val.count += 1;
        trendMap.set(dateStr, val);
      }
    });

    const trendSeries = Array.from(trendMap.values());

    // 12. Category Performance Breakdown
    const { data: categoryProducts } = await supabase
      .from("products")
      .select("category, price")
      .eq("is_archived", false);

    const categoryMap = new Map<string, number>();
    (categoryProducts || []).forEach((p: any) => {
      const cat = p.category || "Uncategorized";
      categoryMap.set(cat, (categoryMap.get(cat) || 0) + Number(p.price || 0));
    });

    const categoryBreakdown = Array.from(categoryMap.entries()).map(([category, revenue]) => ({
      category,
      revenue,
    }));

    return NextResponse.json({
      data: {
        metrics: {
          gmv,
          totalOrders: totalOrders || 0,
          todayOrders: todayOrders || 0,
          activeSellers: activeSellers || 0,
          totalSellers: totalSellers || 0,
          totalBuyers: totalBuyers || 0,
          totalProducts: totalProducts || 0,
          openDisputes: openDisputes || 0,
          pendingKYC: pendingKYC || 0,
          pendingCorporate: pendingCorporate || 0,
          outstandingPayouts,
        },
        recentOrders,
        recentAuditLogs,
        trends: trendSeries,
        categories: categoryBreakdown,
      },
    }, { status: 200 });
  } catch (error: any) {
    console.error("[API Admin Dashboard GET] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to compile admin dashboard metrics." } },
      { status: 500 }
    );
  }
}
