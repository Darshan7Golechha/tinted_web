"use server";

import { LoginInput, LoginUseCase } from "@/application/auth/use-cases/login-use-case";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseAuthRepository } from "@/infrastructure/auth/supabase/supabase-auth-repository";
import { UnauthorizedError, NotFoundError } from "@/domain/shared/errors";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

const MAX_ATTEMPTS = 10;
const LOCKOUT_MINUTES = 15;

export async function handleLogin(
  data: LoginInput,
  redirectTo: string = "/",
  allowedRoles?: string[]
) {
  const supabase = await createServerSupabaseClient();

  // ── Step 1: Pre-auth checks (lockout + suspension) ──
  // Uses .maybeSingle() — a missing profile returns null, not an error.
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, is_active, failed_login_attempts, lockout_until")
    .eq("email", data.email.toLowerCase().trim())
    .maybeSingle();

  if (profile) {
    // Lockout check
    if (profile.lockout_until && new Date(profile.lockout_until) > new Date()) {
      const mins = Math.ceil(
        (new Date(profile.lockout_until).getTime() - Date.now()) / 60_000
      );
      return {
        error: `Account temporarily locked. Try again in ${mins} minute${mins !== 1 ? "s" : ""}.`,
      };
    }

    // Suspension check — reject before Supabase auth is ever attempted.
    if (!profile.is_active) {
      return {
        error: "Your account has been suspended. Contact support@tinted.in",
      };
    }
  }

  // ── Step 2: Attempt authentication ──
  try {
    const authRepository = new SupabaseAuthRepository(supabase);
    const loginUseCase = new LoginUseCase(authRepository);
    await loginUseCase.execute(data);
  } catch (error) {
    if (error instanceof UnauthorizedError || error instanceof NotFoundError) {
      if (profile) {
        const nextAttempts = (profile.failed_login_attempts ?? 0) + 1;
        const nowLocked = nextAttempts >= MAX_ATTEMPTS;

        await supabase
          .from("profiles")
          .update({
            failed_login_attempts: nextAttempts,
            ...(nowLocked && {
              lockout_until: new Date(
                Date.now() + LOCKOUT_MINUTES * 60_000
              ).toISOString(),
            }),
          })
          .eq("id", profile.id);

        if (nowLocked) {
          return {
            error: `Too many failed attempts. Account locked for ${LOCKOUT_MINUTES} minutes.`,
          };
        }

        const remaining = MAX_ATTEMPTS - nextAttempts;
        return {
          error: `Incorrect email or password. ${remaining} attempt${remaining !== 1 ? "s" : ""} remaining.`,
        };
      }

      // Profile not found — generic message prevents user enumeration.
      return { error: "Incorrect email or password." };
    }

    console.error("[Login] Unexpected error:", error);
    return { error: "Something went wrong. Please try again." };
  }

  // ── Step 3: Auth succeeded — reset lockout state ──
  if (profile?.id) {
    await supabase
      .from("profiles")
      .update({ failed_login_attempts: 0, lockout_until: null })
      .eq("id", profile.id);
  }

  // ── Step 4: Role-based redirect ──
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: freshProfile } = await supabase
      .from("profiles")
      .select("role, onboarding_complete")
      .eq("id", user.id)
      .single();

    if (freshProfile) {
      // Role validation for login portals
      if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(freshProfile.role)) {
        await supabase.auth.signOut();

        if (allowedRoles.includes("seller")) {
          return {
            error: "Customers must sign in via the Customer portal.",
          };
        } else if (allowedRoles.includes("buyer")) {
          return {
            error: "Artisans must sign in via the Artisan portal.",
          };
        }
        return {
          error: "Access denied. Please use the correct login portal.",
        };
      }

      if (!freshProfile.onboarding_complete) {
        if (freshProfile.role === "buyer")     redirect("/onboarding/buyer");
        if (freshProfile.role === "seller")    redirect("/onboarding/seller");
        if (freshProfile.role === "corporate") redirect("/onboarding/corporate");
      }

      if (freshProfile.role === "seller")  redirect("/dashboard");
      if (freshProfile.role === "admin")   redirect("/admin");
      // buyer + corporate both land on home
      redirect("/");
    }
  }

  redirect(redirectTo);
}

export async function handleBuyerLogin(data: LoginInput, redirectTo: string = "/") {
  return handleLogin(data, redirectTo, ["buyer", "corporate"]);
}

export async function handleSellerLogin(data: LoginInput, redirectTo: string = "/dashboard") {
  return handleLogin(data, redirectTo, ["seller"]);
}

export async function handleGoogleSignIn() {
  let url: string;
  try {
    const supabase = await createServerSupabaseClient();
    const authRepository = new SupabaseAuthRepository(supabase);
    const headersList = await headers();
    const host = headersList.get("host");
    const protocol = process.env.NODE_ENV === "development" ? "http" : "https";
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || `${protocol}://${host}`;
    url = await authRepository.signInWithOAuth("google", `${baseUrl}/auth/callback`);
  } catch (error) {
    console.error("[GoogleSignIn] Error:", error);
    return { error: "Failed to initialize Google login. Please try again." };
  }
  if (url) redirect(url);
}
