import { SellerOnboardingForm } from "@/presentation/components/auth/seller-onboarding-form";
import { handleSellerOnboarding } from "./actions";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { redirect } from "next/navigation";

export default async function SellerOnboardingPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirect=/onboarding/seller");
  }

  // Fetch profile to check role and if already complete
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, onboarding_complete")
    .eq("id", user.id)
    .returns<{ role: string; onboarding_complete: boolean }[]>()
    .single();

  if (!profile || profile.role !== "seller") {
    redirect("/");
  }

  if (profile.onboarding_complete) {
    redirect("/dashboard");
  }

  return (
    <main className="min-h-screen bg-muted/30 py-20 px-6">
      <div className="max-w-4xl mx-auto space-y-12">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-display font-bold tracking-tight">Become an Artisan</h1>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Welcome to the Tinted family. Complete your business details below to start selling your handmade treasures to customers across India.
          </p>
        </div>

        <SellerOnboardingForm onSubmit={handleSellerOnboarding} />
      </div>
    </main>
  );
}
