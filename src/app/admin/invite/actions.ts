"use server";

import { createServerSupabaseClient } from "@/infrastructure/supabase/server";

import { headers } from "next/headers";

export async function createAdminInvite(email: string) {
  const supabase = await createServerSupabaseClient();
  
  // 1. Get current user
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new Error("Unauthorized");

  // 2. Check superadmin role
  const { data: adminProfile, error: profileError } = await supabase
    .from("admin_profiles")
    .select("is_superadmin")
    .eq("id", user.id)
    .single();

  if (profileError || !adminProfile?.is_superadmin) {
    throw new Error("Only superadmins can create admin invites.");
  }

  // 3. Create invite token
  // valid for 48 hours
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + 48);

  const { data: invite, error: insertError } = await supabase
    .from("admin_invites")
    .insert({
      email,
      created_by: user.id,
      expires_at: expiresAt.toISOString(),
    })
    .select("token")
    .single();

  if (insertError || !invite) {
    throw new Error("Failed to create invite token.");
  }

  // Return invite link
  const headersList = await headers();
  const host = headersList.get("host");
  const protocol = process.env.NODE_ENV === "development" ? "http" : "https";
  const origin = process.env.NEXT_PUBLIC_APP_URL || `${protocol}://${host}`;
  return `${origin}/signup/admin?token=${invite.token}`;
}
