import Link from "next/link";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { headers } from "next/headers";
import { Button } from "@/presentation/components/ui/button";

export const metadata = {
  title: "Reset Password | Tinted",
};

async function handleResetPassword(formData: FormData) {
  "use server";
  const email = formData.get("email") as string;
  if (!email) {
    return { error: "Email is required." };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const headersList = await headers();
    const host = headersList.get("host");
    const protocol = process.env.NODE_ENV === "development" ? "http" : "https";
    const origin = process.env.NEXT_PUBLIC_APP_URL || `${protocol}://${host}`;

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${origin}/auth/callback?next=/account/update-password`,
    });

    if (error) {
      return { error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error("Password reset error:", error);
    return { error: "Something went wrong. Please try again." };
  }
}

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white p-8 border rounded-2xl shadow-sm">
        <div className="text-center space-y-2">
          <Link href="/" className="font-display text-3xl font-bold tracking-tighter text-primary">
            TINTED
          </Link>
          <h2 className="text-2xl font-display font-bold text-gray-900 mt-6">
            Reset your password
          </h2>
          <p className="text-xs text-gray-500 max-w-xs mx-auto leading-relaxed">
            Enter the email address associated with your account, and we'll send you a link to reset your password.
          </p>
        </div>

        <form action={async (formData) => {
          "use server";
          // We can use a client component for state if needed, but for simplicity
          // we can redirect or show success. Let's make it a clean server-action action form.
          await handleResetPassword(formData);
        }} className="mt-8 space-y-6">
          <div className="rounded-md shadow-sm space-y-4">
            <div>
              <label htmlFor="email" className="block text-xs font-semibold text-gray-700 mb-1">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="appearance-none rounded-xl relative block w-full px-3 py-2.5 border border-gray-200 placeholder-gray-400 text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm font-medium transition-all"
                placeholder="john@example.com"
              />
            </div>
          </div>

          <div>
            <Button
              type="submit"
              className="w-full flex justify-center py-2.5 px-4 text-sm font-semibold rounded-xl text-white bg-primary hover:bg-primary/95 transition-all shadow-sm"
            >
              Send Reset Link
            </Button>
          </div>

          <div className="text-center mt-4">
            <Link
              href="/login"
              className="text-xs font-semibold text-primary hover:underline underline-offset-4"
            >
              Back to login
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
