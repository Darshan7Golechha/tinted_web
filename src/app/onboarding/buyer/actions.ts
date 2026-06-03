"use server";

import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { redirect } from "next/navigation";
import { z } from "zod";

const Schema = z.object({
  full_name: z
    .string()
    .min(2, "Name must be at least 2 characters.")
    .max(100, "Name must be under 100 characters."),
  avatar_url: z.string().url().optional().or(z.literal("")),
});

export async function completeBuyerOnboarding(input: {
  full_name: string;
  avatar_url?: string;
}) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated." };

  const parsed = Schema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input." };
  }

  // Single atomic update — all three fields or nothing.
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.full_name,
      ...(parsed.data.avatar_url ? { avatar_url: parsed.data.avatar_url } : {}),
      onboarding_complete: true,
    })
    .eq("id", user.id);

  if (error) {
    console.error("[BuyerOnboarding] Update error:", error.message);
    return { error: "Failed to save your profile. Please try again." };
  }

  redirect("/");
}
