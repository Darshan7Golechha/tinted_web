"use server";

import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { kycEncrypt } from "@/lib/crypto";

const KYCSchema = z.object({
  pan:               z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, "Invalid PAN format."),
  bank_account_no:   z.string().min(9, "Invalid account number.").max(18),
  bank_ifsc:         z.string().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Invalid IFSC code."),
  bank_account_name: z.string().min(2, "Account name is required."),
  gst_number:        z.string().optional().or(z.literal("")),
});

export async function submitKYC(data: z.infer<typeof KYCSchema>) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized." };

  const parsed = KYCSchema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.errors[0]?.message ?? "Invalid input." };

  const panEnc  = kycEncrypt(parsed.data.pan.toUpperCase());
  const bankEnc = kycEncrypt(parsed.data.bank_account_no);

  const { error: kycError } = await supabase
    .from("seller_kyc")
    .upsert({
      id:                      user.id,
      pan_encrypted:           panEnc,
      bank_account_encrypted:  bankEnc,
      bank_ifsc:               parsed.data.bank_ifsc.toUpperCase(),
      bank_account_name:       parsed.data.bank_account_name,
      gst_number:              parsed.data.gst_number || null,
      submitted_at:            new Date().toISOString(),
    });

  if (kycError) {
    console.error("[DashboardKYC] seller_kyc error:", kycError.message);
    return { error: "Failed to save KYC details. Please try again." };
  }

  // Update kyc_status in seller_profiles. Since onboarding is already complete,
  // we don't necessarily have to touch profiles.onboarding_complete, but doing so is safe.
  const [statusResult, profileResult] = await Promise.all([
    supabase
      .from("seller_profiles")
      .upsert({
        id:          user.id,
        kyc_status:  "submitted",
      }),
    supabase
      .from("profiles")
      .update({ onboarding_complete: true })
      .eq("id", user.id),
  ]);

  if (statusResult.error) {
    console.error("[DashboardKYC] kyc_status update error:", statusResult.error.message);
    return { error: "Failed to update verification status. Please try again." };
  }

  if (profileResult.error) {
    console.error("[DashboardKYC] onboarding_complete error:", profileResult.error.message);
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/kyc");

  redirect("/dashboard");
}
