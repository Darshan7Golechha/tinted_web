"use server";

import { SignupInput } from "@/application/auth/use-cases/signup-use-case";
import { SignupUseCase } from "@/application/auth/use-cases/signup-use-case";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseAuthRepository } from "@/infrastructure/auth/supabase/supabase-auth-repository";
import { ConflictError, ValidationError } from "@/domain/shared/errors";

import { headers } from "next/headers";

export async function handleSignup(data: SignupInput) {
  try {
    const supabase = await createServerSupabaseClient();
    const authRepository = new SupabaseAuthRepository(supabase);
    const signupUseCase = new SignupUseCase(authRepository);
    
    const headersList = await headers();
    const host = headersList.get("host");
    const protocol = process.env.NODE_ENV === "development" ? "http" : "https";
    const origin = process.env.NEXT_PUBLIC_APP_URL || `${protocol}://${host}`;

    await signupUseCase.execute({
      ...data,
      emailRedirectTo: `${origin}/auth/callback`,
    });

    return { success: true };
  } catch (error) {
    console.error("Signup error:", error);
    
    if (error instanceof ConflictError) {
      return { error: error.message };
    }
    
    if (error instanceof ValidationError) {
      return { error: "Please check the highlighted fields." };
    }

    return { error: "Something went wrong. Please try again later." };
  }
}
