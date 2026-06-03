import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { redirect } from "next/navigation";
import BuyerOnboardingForm from "./BuyerOnboardingForm";

export const metadata = { title: "Complete Your Profile — Tinted" };

export default async function BuyerOnboardingPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, onboarding_complete, full_name")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "buyer") redirect("/");
  if (profile.onboarding_complete) redirect("/");

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <span className="text-2xl font-bold text-indigo-600">tinted.</span>
          <h1 className="mt-4 text-xl font-semibold text-gray-900">One last step</h1>
          <p className="mt-1 text-sm text-gray-500">
            Set up your profile so sellers know who you are.
          </p>
        </div>
        <BuyerOnboardingForm prefillName={profile.full_name ?? ""} />
      </div>
    </div>
  );
}
