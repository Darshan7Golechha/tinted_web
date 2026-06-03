"use server";

import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { redirect } from "next/navigation";

export async function selectOAuthRole(role: "buyer" | "seller" | "corporate") {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Update auth metadata
  await supabase.auth.updateUser({
    data: { role },
  });

  // Update profiles table
  await supabase.from("profiles").update({ role }).eq("id", user.id);

  // Redirect to their respective onboarding
  if (role === "seller") {
    redirect("/onboarding/seller");
  } else if (role === "corporate") {
    redirect("/onboarding/corporate");
  } else {
    redirect("/");
  }
}
