"use server";

import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { revalidatePath } from "next/cache";

export interface UpdateSellerSettingsInput {
  storeName: string;
  storeSlug: string;
  bio: string;
  city: string;
  state: string;
  coverPhotoUrl?: string;
  phone?: string;
}

export async function updateSellerProfileSettingsAction(input: UpdateSellerSettingsInput) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "You must be logged in to update shop settings." };
    }

    if (!input.storeName || input.storeName.trim().length === 0) {
      return { success: false, error: "Store name is required." };
    }

    // Format slug
    const formattedSlug = (input.storeSlug || input.storeName)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");

    // 1. Check if slug is taken by another seller
    if (formattedSlug) {
      const { data: existing } = await supabase
        .from("seller_profiles")
        .select("id")
        .eq("store_slug", formattedSlug)
        .neq("id", user.id)
        .single();

      if (existing) {
        return { success: false, error: `The handle '@${formattedSlug}' is already taken by another store.` };
      }
    }

    // 2. Update seller_profiles table
    const { error: sellerError } = await supabase
      .from("seller_profiles")
      .update({
        store_name: input.storeName.trim(),
        store_slug: formattedSlug,
        bio: input.bio ? input.bio.trim() : null,
        city: input.city ? input.city.trim() : "",
        state: input.state ? input.state.trim() : "",
        cover_photo_url: input.coverPhotoUrl ? input.coverPhotoUrl.trim() : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    if (sellerError) {
      return { success: false, error: sellerError.message };
    }

    // 3. Update profiles table (phone & brand name)
    if (input.phone !== undefined) {
      await supabase
        .from("profiles")
        .update({
          phone: input.phone ? input.phone.trim() : null,
          brand_name: input.storeName.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/settings");
    if (formattedSlug) {
      revalidatePath(`/shop/${formattedSlug}`);
    }

    return { success: true };
  } catch (err: any) {
    console.error("Failed to update seller settings:", err);
    return { success: false, error: err.message || "An unexpected error occurred." };
  }
}
