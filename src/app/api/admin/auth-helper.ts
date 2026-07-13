import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";

export async function checkAdminAuth(request: Request) {
  const supabase = await createServerSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      user: null,
      isAdmin: false,
      isSuperadmin: false,
      supabase,
      errorResponse: NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to access admin functions." } },
        { status: 401 }
      ),
    };
  }

  // Fetch role from profiles
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profileError || profile?.role !== "admin") {
    return {
      user,
      isAdmin: false,
      isSuperadmin: false,
      supabase,
      errorResponse: NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Forbidden: Admin privileges required." } },
        { status: 403 }
      ),
    };
  }

  // Fetch superadmin status from admin_profiles
  const { data: adminProfile } = await supabase
    .from("admin_profiles")
    .select("is_superadmin")
    .eq("id", user.id)
    .single();

  const isSuperadmin = !!adminProfile?.is_superadmin;

  return {
    user,
    isAdmin: true,
    isSuperadmin,
    supabase,
    errorResponse: null,
  };
}
