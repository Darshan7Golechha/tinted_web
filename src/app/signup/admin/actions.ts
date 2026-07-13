"use server";

import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { redirect } from "next/navigation";

export async function acceptAdminInvite(formData: FormData) {
  const token = formData.get("token") as string;
  const fullName = formData.get("fullName") as string;
  const password = formData.get("password") as string;

  if (!token || !fullName || !password) {
    return { error: "Missing required fields." };
  }

  const supabase = await createServerSupabaseClient();

  // 1. Verify token
  const { data: invite, error: inviteError } = await supabase
    .from("admin_invites")
    .select("id, email, expires_at, status")
    .eq("token", token)
    .single();

  if (inviteError || !invite) {
    return { error: "Invalid invite link." };
  }

  if (invite.status !== "pending") {
    return { error: `This invite has already been ${invite.status}.` };
  }

  if (new Date(invite.expires_at) < new Date()) {
    // Update status to expired
    await supabase.from("admin_invites").update({ status: "expired" }).eq("id", invite.id);
    return { error: "This invite has expired. Please request a new one." };
  }

  // 2. Sign up the user using Supabase Auth
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: invite.email,
    password,
    options: {
      data: {
        full_name: fullName,
        role: "admin", // Sets the role in profiles via the DB trigger
      },
    },
  });

  if (authError) {
    return { error: authError.message };
  }

  // 3. Create the admin_profiles record (is_superadmin = false by default)
  if (authData.user) {
    const { error: profileError } = await supabase
      .from("admin_profiles")
      .insert({
        id: authData.user.id,
        is_superadmin: false,
      });
      
    if (profileError) {
       console.error("Failed to create admin profile:", profileError);
       // we continue anyway because the core profile is created, but it's an edge case
    }
  }

  // 4. Mark invite as used
  await supabase.from("admin_invites").update({ status: "used" }).eq("id", invite.id);

  // 5. Redirect to admin dashboard
  redirect("/admin");
}
