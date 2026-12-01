"use server";

import { createServerSupabaseClient } from "@/infrastructure/supabase/server";

export async function verifyAdminCredentials(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  try {
    const supabase = await createServerSupabaseClient();

    // 1. Attempt login
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) {
      return { error: "Invalid email or password." };
    }

    if (!data.user) {
      return { error: "Failed to sign in." };
    }

    // 2. Verify role is admin
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .single();

    if (!profile || profile.role !== "admin") {
      // Sign out since they are not admin
      await supabase.auth.signOut();
      return { error: "Access denied. Not an admin." };
    }

    // Success - credentials verified, proceed to 2FA step
    return { success: true };
  } catch (err: any) {
    console.error("Admin login credentials verification error:", err);
    return { error: err.message || "An unexpected error occurred." };
  }
}
