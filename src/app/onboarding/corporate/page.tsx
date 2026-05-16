import { CorporateOnboardingForm } from "@/presentation/components/auth/corporate-onboarding-form";
import { handleCorporateOnboarding } from "./actions";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { redirect } from "next/navigation";

export default async function CorporateOnboardingPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirect=/onboarding/corporate");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, onboarding_complete")
    .eq("id", user.id)
    .returns<{ role: string; onboarding_complete: boolean }[]>()
    .single();

  if (!profile || profile.role !== "corporate") {
    redirect("/");
  }

  if (profile.onboarding_complete) {
    redirect("/dashboard");
  }

  return (
    <main className="min-h-screen bg-muted/30 py-20 px-6">
      <div className="max-w-4xl mx-auto space-y-12">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-display font-bold tracking-tight">Corporate Partners</h1>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Scale your gifting and corporate events with authentic Indian handcrafts. Complete your company profile to unlock exclusive corporate pricing.
          </p>
        </div>

        <CorporateOnboardingForm onSubmit={handleCorporateOnboarding} />
      </div>
    </main>
  );
}
