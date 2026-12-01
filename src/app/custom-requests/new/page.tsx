import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { redirect } from "next/navigation";
import CustomRequestClient from "./CustomRequestClient";

export const metadata = {
  title: "Request Custom Creation — Tinted",
  description: "Get verified artisans to create bespoke handcrafted gifts.",
};

export default async function NewCustomRequestPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirect=/custom-requests/new");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role === "seller") {
    redirect("/dashboard?notice=custom_requests_for_buyers");
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <CustomRequestClient />
    </div>
  );
}
