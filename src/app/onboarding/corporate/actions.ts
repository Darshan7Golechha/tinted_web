"use server";

import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { redirect } from "next/navigation";
import { z } from "zod";

// GST number format: 15 alphanumeric characters (Indian standard)
const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

const CorporateOnboardingSchema = z.object({
  company_name: z
    .string()
    .min(2, "Company name must be at least 2 characters")
    .max(100, "Company name must be under 100 characters"),
  gst_number: z
    .string()
    .toUpperCase()
    .regex(gstRegex, "Invalid GST number format")
    .optional()
    .or(z.literal("")),
  billing_address_line1: z.string().max(200).optional().or(z.literal("")),
  billing_address_line2: z.string().max(200).optional().or(z.literal("")),
  billing_city:     z.string().max(100).optional().or(z.literal("")),
  billing_state:    z.string().max(100).optional().or(z.literal("")),
  billing_pincode:  z
    .string()
    .regex(/^\d{6}$/, "Pincode must be 6 digits")
    .optional()
    .or(z.literal("")),
});

export type CorporateOnboardingInput = z.infer<typeof CorporateOnboardingSchema>;

export async function completeCorporateOnboarding(
  input: CorporateOnboardingInput
) {
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated." };
  }

  // Validate input
  const parsed = CorporateOnboardingSchema.safeParse(input);
  if (!parsed.success) {
    const firstError = parsed.error.errors[0];
    return { error: firstError?.message ?? "Invalid input." };
  }

  const d = parsed.data;

  // Build billing address JSONB only if at least line1 is provided
  const billingAddress =
    d.billing_address_line1
      ? {
          line1:   d.billing_address_line1,
          line2:   d.billing_address_line2 || null,
          city:    d.billing_city || null,
          state:   d.billing_state || null,
          pincode: d.billing_pincode || null,
        }
      : null;

  // Upsert corporate_profiles (stub created by trigger on signup)
  const { error: profileError } = await supabase
    .from("corporate_profiles")
    .upsert({
      id:              user.id,
      company_name:    d.company_name,
      gst_number:      d.gst_number || null,
      billing_address: billingAddress,
      contact_person:  user.user_metadata?.full_name ?? "",
    })
    .eq("id", user.id);

  if (profileError) {
    console.error("[CorporateOnboarding] Profile upsert error:", profileError);
    return { error: "Failed to save your details. Please try again." };
  }

  // Mark base profile onboarding complete
  const { error: baseError } = await supabase
    .from("profiles")
    .update({ onboarding_complete: true })
    .eq("id", user.id);

  if (baseError) {
    console.error("[CorporateOnboarding] Base profile update error:", baseError);
    return { error: "Failed to complete onboarding. Please try again." };
  }

  redirect("/");
}
