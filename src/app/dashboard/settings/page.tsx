import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { redirect } from "next/navigation";
import SettingsFormClient from "./SettingsFormClient";

export const metadata = {
  title: "Shop Settings | Artisan Portal",
};

export default async function SettingsPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [sellerRes, profileRes] = await Promise.all([
    supabase
      .from("seller_profiles")
      .select("store_name, store_slug, bio, city, state, cover_photo_url, kyc_status")
      .eq("id", user.id)
      .single(),
    supabase
      .from("profiles")
      .select("phone")
      .eq("id", user.id)
      .single(),
  ]);

  const seller = sellerRes.data || {
    store_name: "",
    store_slug: null,
    bio: null,
    city: "",
    state: "",
    cover_photo_url: null,
    kyc_status: "pending",
  };

  const userPhone = profileRes.data?.phone || null;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold font-display text-gray-900">Shop Settings</h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">Manage storefront details, brand bio, contact info, and public shop layout.</p>
      </div>

      <SettingsFormClient
        initialSeller={seller}
        userEmail={user.email || ""}
        userPhone={userPhone}
      />
    </div>
  );
}

