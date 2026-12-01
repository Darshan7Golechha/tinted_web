"use server";

import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { kycEncrypt } from "@/lib/crypto";

const DocumentSchema = z.object({
  document_type: z.enum(["id_proof", "address_proof", "gst_certificate", "company_reg"]),
  file_url: z.string().url(),
  file_name: z.string().min(1),
});

const KYCSchema = z.object({
  pan:               z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, "Invalid PAN format."),
  bank_account_no:   z.string().min(9, "Invalid account number.").max(18),
  bank_ifsc:         z.string().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Invalid IFSC code."),
  bank_account_name: z.string().min(2, "Account name is required."),
  gst_number:        z.string().optional().or(z.literal("")),
  documents:         z.array(DocumentSchema).optional(),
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
      rejection_reason:        null,
      reviewed_at:             null,
      reviewed_by:             null,
      submitted_at:            new Date().toISOString(),
    });

  if (kycError) {
    console.error("[DashboardKYC] seller_kyc error:", kycError.message);
    return { error: "Failed to save KYC details. Please try again." };
  }

  // Insert uploaded documents into seller_documents if present
  if (parsed.data.documents && parsed.data.documents.length > 0) {
    const docRows = parsed.data.documents.map((doc) => ({
      seller_id: user.id,
      document_type: doc.document_type,
      file_url: doc.file_url,
      file_name: doc.file_name,
      status: "pending",
    }));

    const { error: docsError } = await supabase
      .from("seller_documents")
      .insert(docRows);

    if (docsError) {
      console.error("[DashboardKYC] seller_documents insert error:", docsError.message);
    }
  }

  // Update kyc_status in seller_profiles.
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
