import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (!code) {
    console.error("[AuthCallback] No code provided");
    return NextResponse.redirect(`${origin}/auth/auth-code-error`);
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: any }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component — safe to ignore.
          }
        },
      },
    }
  );

  const { error, data } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error("[AuthCallback] Session exchange error:", error.message);
    return NextResponse.redirect(
      `${origin}/auth/auth-code-error?message=${encodeURIComponent(error.message)}`
    );
  }

  const user = data?.user;
  if (!user) {
    return NextResponse.redirect(`${origin}/auth/auth-code-error`);
  }

  // Fetch profile to determine where to send the user.
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, onboarding_complete, is_active")
    .eq("id", user.id)
    .single();

  // Suspended user — sign out and redirect to error.
  if (profile && !profile.is_active) {
    await supabase.auth.signOut();
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(
        "Your account has been suspended. Contact support@tinted.in"
      )}`
    );
  }

  // New OAuth user with no role set — let them select a role.
  if (!profile || (profile.role === "buyer" && !user.user_metadata?.role)) {
    const hasNoRole = !user.user_metadata?.role;
    if (hasNoRole && profile?.onboarding_complete === false) {
      return NextResponse.redirect(`${origin}/signup/select-role`);
    }
  }

  // Onboarding incomplete — route to the correct wizard.
  if (profile && !profile.onboarding_complete) {
    if (profile.role === "buyer")     return NextResponse.redirect(`${origin}/onboarding/buyer`);
    if (profile.role === "seller")    return NextResponse.redirect(`${origin}/onboarding/seller`);
    if (profile.role === "corporate") return NextResponse.redirect(`${origin}/onboarding/corporate`);
  }

  // Onboarding complete — role-based landing.
  if (profile) {
    if (profile.role === "seller") return NextResponse.redirect(`${origin}/dashboard`);
    if (profile.role === "admin")  return NextResponse.redirect(`${origin}/admin`);
    // buyer + corporate → home
    return NextResponse.redirect(`${origin}/`);
  }

  return NextResponse.redirect(`${origin}/`);
}
