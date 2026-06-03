import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { redirect } from "next/navigation";
import CorporateOnboardingForm from "./CorporateOnboardingForm";

export const metadata = {
  title: "Complete Your Account — Tinted",
};

export default async function CorporateOnboardingPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, onboarding_complete, full_name")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "corporate") redirect("/");
  if (profile.onboarding_complete) redirect("/");

  // Pre-fill company name from signup metadata if available
  const prefillCompanyName =
    (user.user_metadata?.company_name as string) ?? "";

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold text-gray-900">
            Set up your corporate account
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            This takes under a minute. You can update everything later from
            your account settings.
          </p>
        </div>

        <CorporateOnboardingForm
          prefillCompanyName={prefillCompanyName}
          contactPerson={profile.full_name}
        />
      </div>
    </div>
  );
}
