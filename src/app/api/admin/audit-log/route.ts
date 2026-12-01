import { NextResponse } from "next/server";
import { checkAdminAuth } from "../auth-helper";

export async function GET(request: Request) {
  const auth = await checkAdminAuth(request);
  if (auth.errorResponse) return auth.errorResponse;

  const { supabase } = auth;
  const { searchParams } = new URL(request.url);

  const page = parseInt(searchParams.get("page") || "1");
  const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 100);
  const offset = (page - 1) * limit;

  const action = searchParams.get("action") || "";

  try {
    let query = supabase
      .from("admin_audit_log")
      .select(`
        id,
        action,
        target_type,
        target_id,
        notes,
        created_at,
        profiles!inner (
          full_name,
          email
        )
      `, { count: "exact" });

    if (action) {
      query = query.eq("action", action);
    }

    const { data: logs, count, error } = await query
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    const totalCount = count || 0;
    const totalPages = Math.ceil(totalCount / limit);

    const result = (logs || []).map((l) => ({
      id: l.id,
      action: l.action,
      target_type: l.target_type,
      target_id: l.target_id,
      notes: l.notes,
      created_at: l.created_at,
      admin_name: (Array.isArray(l.profiles) ? l.profiles[0] : l.profiles)?.full_name || "System Admin",
      admin_email: (Array.isArray(l.profiles) ? l.profiles[0] : l.profiles)?.email || "",
    }));

    return NextResponse.json({
      data: result,
      meta: {
        page,
        limit,
        total_count: totalCount,
        total_pages: totalPages,
      },
    }, { status: 200 });
  } catch (error: any) {
    console.error("[API Admin AuditLog GET] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to load audit logs." } },
      { status: 500 }
    );
  }
}
