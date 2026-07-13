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

  const q = searchParams.get("q") || "";
  const role = searchParams.get("role") || "";
  const isActive = searchParams.get("is_active");

  try {
    let query = supabase
      .from("profiles")
      .select("*", { count: "exact" });

    if (role) {
      query = query.eq("role", role);
    }

    if (isActive !== null && isActive !== undefined && isActive !== "") {
      query = query.eq("is_active", isActive === "true");
    }

    if (q) {
      query = query.or(`email.ilike.%${q}%,full_name.ilike.%${q}%,brand_name.ilike.%${q}%,company_name.ilike.%${q}%`);
    }

    // Paginated result
    const { data: users, count, error } = await query
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    const totalCount = count || 0;
    const totalPages = Math.ceil(totalCount / limit);

    return NextResponse.json({
      data: users || [],
      meta: {
        page,
        limit,
        total_count: totalCount,
        total_pages: totalPages,
      },
    }, { status: 200 });
  } catch (error: any) {
    console.error("[API Admin Users GET] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to list users." } },
      { status: 500 }
    );
  }
}
