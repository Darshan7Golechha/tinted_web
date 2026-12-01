import { NextResponse } from "next/server";
import { checkAdminAuth } from "../auth-helper";

export async function GET(request: Request) {
  const auth = await checkAdminAuth(request);
  if (auth.errorResponse) return auth.errorResponse;

  const { supabase } = auth;

  try {
    // Fetch all admins from profiles, joining with admin_profiles
    const { data: admins, error } = await supabase
      .from("profiles")
      .select(`
        id,
        email,
        full_name,
        is_active,
        created_at,
        admin_profiles!inner (
          is_superadmin,
          two_fa_enabled
        )
      `)
      .eq("role", "admin")
      .order("created_at", { ascending: true });

    if (error) throw error;

    const result = (admins || []).map((a) => ({
      id: a.id,
      email: a.email,
      full_name: a.full_name,
      is_active: a.is_active,
      created_at: a.created_at,
      is_superadmin: !!(Array.isArray(a.admin_profiles) ? a.admin_profiles[0] : a.admin_profiles)?.is_superadmin,
      two_fa_enabled: !!(Array.isArray(a.admin_profiles) ? a.admin_profiles[0] : a.admin_profiles)?.two_fa_enabled,
    }));

    return NextResponse.json({ data: result }, { status: 200 });
  } catch (error: any) {
    console.error("[API Admin Team GET] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to list admin team." } },
      { status: 500 }
    );
  }
}
