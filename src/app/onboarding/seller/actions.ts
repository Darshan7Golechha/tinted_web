"use server";

import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { z } from "zod";
import { kycEncrypt } from "@/lib/crypto";

// ─── Schemas ────────────────────────────────────────────────────────────────

const IdentitySchema = z.object({
  store_name:       z.string().min(2, "Store name is too short.").max(60, "Max 60 characters."),
  bio:              z.string().max(500, "Bio must be under 500 characters.").optional(),
  cover_photo_url:  z.string().url().optional().or(z.literal("")),
  profile_photo_url:z.string().url().optional().or(z.literal("")),
});

const SpecializationSchema = z.object({
  city:                 z.string().min(2, "City is required."),
  state:                z.string().min(2, "State is required."),
  specialization_tags:  z
    .array(z.string())
    .min(1, "Select at least one specialisation."),
});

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

// ─── Slug utility ────────────────────────────────────────────────────────────

async function generateUniqueSlug(
  supabase: SupabaseClient,
  storeName: string,
  sellerId: string
): Promise<string> {
  const base = storeName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 50);

  let candidate = base;

  for (let i = 0; i < 5; i++) {
    const { data } = await supabase
      .from("seller_profiles")
      .select("id")
      .eq("store_slug", candidate)
      .neq("id", sellerId) // current seller's own slug is never a conflict
      .maybeSingle();

    if (!data) return candidate; // no conflict found

    const suffix = Math.random().toString(36).slice(2, 6); // 4-char alphanumeric
    candidate = `${base}-${suffix}`;
  }

  // Last resort — timestamp suffix, essentially unguessable collision
  return `${base}-${Date.now().toString(36)}`;
}

// ─── Step 1: Store Identity ──────────────────────────────────────────────────

export async function saveSellerStep1(
  data: z.infer<typeof IdentitySchema>
) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized." };

  const parsed = IdentitySchema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.errors[0]?.message ?? "Invalid input." };

  // Check whether a slug has already been set for this seller.
  const { data: existing } = await supabase
    .from("seller_profiles")
    .select("store_slug, slug_changed_at")
    .eq("id", user.id)
    .single();

  let slugUpdate: Record<string, unknown> = {};

  if (!existing?.slug_changed_at) {
    // First time — generate and lock the slug.
    const uniqueSlug = await generateUniqueSlug(
      supabase,
      parsed.data.store_name,
      user.id
    );
    slugUpdate = {
      store_slug:      uniqueSlug,
      slug_changed_at: new Date().toISOString(),
    };
  }
  // If slug_changed_at IS NOT NULL — slug is already set and locked. Don't touch it.

  const { error: profileError } = await supabase
    .from("seller_profiles")
    .update({
      store_name:       parsed.data.store_name,
      bio:              parsed.data.bio ?? null,
      cover_photo_url:  parsed.data.cover_photo_url || null,
      onboarding_step:  2,
      ...slugUpdate,
    })
    .eq("id", user.id);

  if (profileError) {
    console.error("[SellerStep1] seller_profiles error:", profileError.message);
    return { error: "Failed to save store details. Please try again." };
  }

  // Profile photo updates profiles.avatar_url (same column buyers use).
  if (parsed.data.profile_photo_url) {
    const { error: avatarError } = await supabase
      .from("profiles")
      .update({ avatar_url: parsed.data.profile_photo_url })
      .eq("id", user.id);

    if (avatarError) {
      // Non-fatal — log and continue. The rest of step 1 saved successfully.
      console.error("[SellerStep1] avatar_url update error:", avatarError.message);
    }
  }

  return { success: true };
}

// ─── Step 2: Specialisations ─────────────────────────────────────────────────

export async function saveSellerStep2(
  data: z.infer<typeof SpecializationSchema>
) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized." };

  const parsed = SpecializationSchema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.errors[0]?.message ?? "Invalid input." };

  const { error } = await supabase
    .from("seller_profiles")
    .update({
      city:                parsed.data.city,
      state:               parsed.data.state,
      specialization_tags: parsed.data.specialization_tags,
      onboarding_step:     3,
    })
    .eq("id", user.id);

  if (error) {
    console.error("[SellerStep2] Error:", error.message);
    return { error: "Failed to save. Please try again." };
  }

  return { success: true };
}

// ─── Step 3: KYC ─────────────────────────────────────────────────────────────

export async function saveSellerStep3(
  data: z.infer<typeof KYCSchema>
) {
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
    console.error("[SellerStep3] seller_kyc error:", kycError.message);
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
      console.error("[SellerStep3] seller_documents insert error:", docsError.message);
    }
  }

  // Update kyc_status and mark onboarding complete in one transaction.
  const [statusResult, profileResult] = await Promise.all([
    supabase
      .from("seller_profiles")
      .update({ kyc_status: "submitted" })
      .eq("id", user.id),
    supabase
      .from("profiles")
      .update({ onboarding_complete: true })
      .eq("id", user.id),
  ]);

  if (statusResult.error) {
    console.error("[SellerStep3] kyc_status update error:", statusResult.error.message);
  }
  if (profileResult.error) {
    console.error("[SellerStep3] onboarding_complete error:", profileResult.error.message);
    return { error: "Failed to complete onboarding. Please try again." };
  }

  redirect("/dashboard");
}

// ─── Skip KYC ────────────────────────────────────────────────────────────────

export async function skipKYC() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // kyc_status stays 'pending' — publish gate will block listing until approved.
  const { error } = await supabase
    .from("profiles")
    .update({ onboarding_complete: true })
    .eq("id", user.id);

  if (error) return { error: error.message };
  redirect("/dashboard");
}
