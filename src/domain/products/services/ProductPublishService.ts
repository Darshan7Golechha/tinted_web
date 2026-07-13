import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Thrown when a seller attempts to publish a product without approved KYC.
 * Catch this in your publish server action and return a structured error.
 */
export class KYCNotApprovedError extends Error {
  constructor() {
    super("Complete KYC verification before publishing products.");
    this.name = "KYCNotApprovedError";
  }
}

/**
 * Call this at the top of any publish product server action.
 * Throws KYCNotApprovedError if the seller's KYC is not approved.
 *
 * Usage:
 *   import { assertCanPublish, KYCNotApprovedError } from "@/domain/products/services/ProductPublishService";
 *
 *   export async function publishProduct(productId: string) {
 *     const supabase = await createServerSupabaseClient();
 *     const { data: { user } } = await supabase.auth.getUser();
 *     try {
 *       await assertCanPublish(supabase, user.id);
 *     } catch (e) {
 *       if (e instanceof KYCNotApprovedError) return { error: e.message };
 *       throw e;
 *     }
 *     // ... rest of publish logic
 *   }
 */
export async function assertCanPublish(
  supabase: SupabaseClient,
  sellerId: string
): Promise<void> {
  const { data, error } = await supabase
    .from("seller_profiles")
    .select("kyc_status")
    .eq("id", sellerId)
    .single();

  if (error || !data) {
    throw new Error("Seller profile not found.");
  }

  if (data.kyc_status !== "approved") {
    throw new KYCNotApprovedError();
  }
}
