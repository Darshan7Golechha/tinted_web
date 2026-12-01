import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/infrastructure/supabase/server";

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

    // Call RPC function to refresh the materialized view
    const { error } = await supabase.rpc("refresh_materialized_views");

    if (error) {
      throw new Error(`Failed to refresh materialized views: ${error.message}`);
    }

    return NextResponse.json(
      { data: { message: "Materialized views refreshed concurrently." } },
      { status: 200, headers: { "X-Request-ID": requestId } }
    );
  } catch (error: any) {
    console.error("[CRON Refresh Materialized Views] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Cron execution failed." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
