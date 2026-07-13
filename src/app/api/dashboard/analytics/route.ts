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
        { error: { code: "UNAUTHORIZED", message: "Please sign in to view analytics." } },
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
        { error: { code: "FORBIDDEN", message: "Only sellers can view dashboard analytics." } },
        { status: 403, headers: { "X-Request-ID": requestId } }
      );
    }

    // 3. Enforce Rate Limiting (20 requests/min)
    const rateCheck = await checkRateLimit(user.id, "dashboard-analytics", [
      { window: "1m", limit: 20 }
    ]);

    const rateHeaders: Record<string, string> = {
      "X-Request-ID": requestId,
    };
    if (rateCheck.limit !== undefined) rateHeaders["X-RateLimit-Limit"] = rateCheck.limit.toString();
    if (rateCheck.remaining !== undefined) rateHeaders["X-RateLimit-Remaining"] = rateCheck.remaining.toString();
    if (rateCheck.reset !== undefined) rateHeaders["X-RateLimit-Reset"] = rateCheck.reset.toString();

    if (!rateCheck.success) {
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMIT_EXCEEDED",
            message: "Too many requests. Please try again later."
          }
        },
        { status: 429, headers: rateHeaders }
      );
    }

    // 4. Parse search parameters
    const period = searchParams.get("period") || "30d";
    if (!["7d", "30d", "90d", "all"].includes(period)) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid period parameter." } },
        { status: 400, headers: rateHeaders }
      );
    }

    const sectionsParam = searchParams.get("sections");
    const allowedSections = ["revenue", "orders", "products", "customers", "reviews", "benchmarking"];
    let sections = allowedSections;
    if (sectionsParam) {
      sections = sectionsParam
        .split(",")
        .map((s) => s.trim())
        .filter((s) => allowedSections.includes(s));
    }

    if (sections.length === 0) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "At least one valid section is required." } },
        { status: 400, headers: rateHeaders }
      );
    }

    // 5. Execute use case
    const repository = new SupabaseAnalyticsRepository(supabase);
    const useCase = new GetDashboardAnalytics(repository);
    const data = await useCase.execute(user.id, period, sections);

    return NextResponse.json(
      { data },
      { status: 200, headers: rateHeaders }
    );
  } catch (error: any) {
    console.error("[API Dashboard Analytics GET] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to retrieve dashboard analytics." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
