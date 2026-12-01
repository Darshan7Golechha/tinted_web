import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseAnalyticsRepository } from "@/infrastructure/analytics/supabase/supabase-analytics-repository";
import { GenerateAIInsight } from "@/application/analytics/use-cases/GenerateAIInsight";

export async function POST(request: Request) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  // Security Check: Strict CRON_SECRET verification (fail closed)
  const authHeader = request.headers.get("Authorization");
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Invalid or missing cron auth token." } },
      { status: 401, headers: { "X-Request-ID": requestId } }
    );
  }

  try {
    const supabase = await createAdminSupabaseClient();

    // 1. Fetch all active sellers
    const { data: sellers, error: sellerError } = await supabase
      .from("profiles")
      .select("id")
      .eq("role", "seller");

    if (sellerError) {
      throw new Error(`Failed to fetch sellers: ${sellerError.message}`);
    }

    const repository = new SupabaseAnalyticsRepository(supabase);
    const useCase = new GenerateAIInsight(repository);

    const results = [];
    for (const seller of sellers || []) {
      try {
        const insight = await useCase.execute(seller.id);
        results.push({ sellerId: seller.id, status: "success", insightSnippet: insight.slice(0, 30) });
      } catch (err: any) {
        console.error(`Failed weekly insight for seller ${seller.id}:`, err);
        results.push({ sellerId: seller.id, status: "failed", error: err.message });
      }
    }

    return NextResponse.json(
      { data: { processed: results.length, details: results } },
      { status: 200, headers: { "X-Request-ID": requestId } }
    );
  } catch (error: any) {
    console.error("[CRON Weekly AI Insight] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Cron execution failed." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
