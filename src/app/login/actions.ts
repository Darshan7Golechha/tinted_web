
"use server";

import { LoginInput, LoginUseCase } from "@/application/auth/use-cases/login-use-case";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseAuthRepository } from "@/infrastructure/auth/supabase/supabase-auth-repository";
import { UnauthorizedError, NotFoundError } from "@/domain/shared/errors";
import { redirect } from "next/navigation";

export async function handleLogin(data: LoginInput, redirectTo: string = "/") {
  try {
    const supabase = await createServerSupabaseClient();
    const authRepository = new SupabaseAuthRepository(supabase);
    const loginUseCase = new LoginUseCase(authRepository);

    await loginUseCase.execute(data);
  } catch (error) {
    console.error("Login error:", error);
    
    if (error instanceof UnauthorizedError) {
      return { error: "Invalid email or password." };
    }
    
    if (error instanceof NotFoundError) {
      return { error: "No profile found for this user." };
    }

    return { error: "Something went wrong. Please try again." };
  }

  // Redirect on success
  redirect(redirectTo);
}
