import { CorporateUpgradeInputSchema, CorporateUpgradeInput } from "@/domain/corporate/entities/CorporateUpgradeInput";
import { ValidationError, ForbiddenError } from "@/domain/shared/errors";
import { createClient } from "@/infrastructure/supabase/client";
import { SupabaseClient } from "@supabase/supabase-js";

export class UpgradeToCorporate {
  private supabase: SupabaseClient;

  constructor(supabase?: SupabaseClient) {
    this.supabase = supabase || createClient();
  }

  async execute(userId: string, input: CorporateUpgradeInput): Promise<any> {
    // 1. Validate input
    const parsed = CorporateUpgradeInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.errors[0]?.message || "Validation failed");
    }

    const data = parsed.data;

    // 2. Fetch base profile
    const { data: profile, error: profileErr } = await this.supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    if (profileErr || !profile) {
      throw new ValidationError("User profile not found");
    }

    if (profile.role === "corporate") {
      // Return successfully (idempotent)
      return profile;
    }

    if (profile.role === "admin") {
      throw new ForbiddenError("Administrators cannot be upgraded to corporate buyers");
    }

    // 3. Upsert into corporate_profiles
    const billingAddress = {
      line1: data.billing_address_line1,
      line2: data.billing_address_line2 || null,
      city: data.billing_city,
      state: data.billing_state,
      postalCode: data.billing_pincode,
    };

    const { error: corpErr } = await this.supabase
      .from("corporate_profiles")
      .upsert({
        id: userId,
        company_name: data.company_name,
        gst_number: data.gst_number || null,
        billing_address: billingAddress,
        contact_person: profile.full_name || "",
      });

    if (corpErr) {
      throw new Error(`Failed to save corporate profile: ${corpErr.message}`);
    }

    // 4. Update role in profiles table
    const { data: updatedProfile, error: updateErr } = await this.supabase
      .from("profiles")
      .update({ role: "corporate" })
      .eq("id", userId)
      .select()
      .single();

    if (updateErr) {
      throw new Error(`Failed to update user role to corporate: ${updateErr.message}`);
    }

    return updatedProfile;
  }
}
