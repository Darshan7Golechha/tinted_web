"use server";

import { SellerOnboardingInput, CompleteSellerOnboardingUseCase } from "@/application/auth/use-cases/complete-seller-onboarding-use-case";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseAuthRepository } from "@/infrastructure/auth/supabase/supabase-auth-repository";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function handleSellerOnboarding(data: SellerOnboardingInput) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) throw new Error("Not authenticated");

    const authRepository = new SupabaseAuthRepository(supabase);
    const useCase = new CompleteSellerOnboardingUseCase(authRepository);

    await useCase.execute(user.id, data);
    
    revalidatePath("/profile");
  } catch (error: any) {
    console.error("Onboarding error:", error);
    return { error: error.message || "Failed to complete onboarding." };
  }

  redirect("/dashboard");
}
