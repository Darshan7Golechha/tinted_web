import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { redirect } from "next/navigation";
import SellerWizard from "./SellerWizard";

export const metadata = {
  title: "Artisan Onboarding — Tinted",
};

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function SellerOnboardingPage({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;
  const stepParam = typeof resolvedSearchParams?.step === "string" ? parseInt(resolvedSearchParams.step, 10) : null;

  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, onboarding_complete, avatar_url")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "seller") redirect("/");

  const { data: sellerProfile } = await supabase
    .from("seller_profiles")
    .select("onboarding_step, store_name, store_slug, slug_changed_at, bio, cover_photo_url, city, state, specialization_tags, kyc_status")
    .eq("id", user.id)
    .single();

  if (profile.onboarding_complete) {
    redirect("/dashboard");
  }

  const currentStep = stepParam && [1, 2, 3].includes(stepParam) 
    ? stepParam 
    : (sellerProfile?.onboarding_step ?? 1);

  const initialData = sellerProfile
    ? {
        ...sellerProfile,
        profile_photo_url: profile.avatar_url,
      }
    : null;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-5xl mx-auto flex justify-between items-center">
          <span className="text-xl font-bold text-indigo-600">tinted.</span>
          <div className="flex items-center gap-2">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={`w-8 h-1 rounded-full ${
                  s <= currentStep ? "bg-indigo-600" : "bg-gray-200"
                }`}
              />
            ))}
          </div>
        </div>
      </header>

      <main className="flex-1 py-12 px-4">
        <div className="max-w-xl mx-auto">
          <SellerWizard
            currentStep={currentStep}
            initialData={initialData}
          />
        </div>
      </main>
    </div>
  );
}
