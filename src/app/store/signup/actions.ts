"use server";

import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { headers } from "next/headers";

export async function handleSellerSignup(formData: any) {
  const {
    fullName,
    email,
    password,
    phone,
    storeName,
    city,
    state,
    bio,
    category,
  } = formData;

  try {
    const supabase = await createServerSupabaseClient();
    const headersList = await headers();
    const host = headersList.get("host");
    const protocol = process.env.NODE_ENV === "development" ? "http" : "https";
    const origin = process.env.NEXT_PUBLIC_APP_URL || `${protocol}://${host}`;

    // 1. Sign up the user
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password: password,
      options: {
        data: {
          full_name: fullName,
          role: "seller",
          store_name: storeName || `${fullName}'s Store`,
          city: city || "",
          state: state || "",
        },
        emailRedirectTo: `${origin}/auth/callback`,
      },
    });

    if (error) {
      return { error: error.message };
    }

    if (!data.user) {
      return { error: "Failed to create seller account." };
    }

    const session = data.session;
    const userId = data.user.id;

    // 2. Update user profile details
    await supabase.from("profiles").update({ phone }).eq("id", userId);
    
    // 3. Update seller profile details
    const sellerUpdate: any = {};
    if (bio) sellerUpdate.bio = bio;
    if (category) sellerUpdate.specialization_tags = [category];

    if (Object.keys(sellerUpdate).length > 0) {
      await supabase.from("seller_profiles").update(sellerUpdate).eq("id", userId);
    }

    return { success: true, emailVerificationRequired: !session };
  } catch (error: any) {
    console.error("Seller signup error:", error);
    return { error: error.message || "Something went wrong. Please try again." };
  }
}
