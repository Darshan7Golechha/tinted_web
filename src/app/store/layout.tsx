import Link from "next/link";
import { StoreNavbar } from "./StoreNavbar";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";

export default async function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let isLoggedIn = false;
  let isSeller = false;

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      isLoggedIn = true;
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      
      isSeller = profile?.role === "seller";
    }
  } catch (err) {
    console.error("Failed to fetch session for StoreLayout:", err);
  }

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <StoreNavbar isLoggedIn={isLoggedIn} isSeller={isSeller} />

      {/* Main Content */}
      <main className="flex-grow">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-gray-50 border-t py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex gap-4 text-xs font-semibold text-gray-500">
            <Link href="/terms" className="hover:text-primary">Terms of Service</Link>
            <Link href="/privacy" className="hover:text-primary">Privacy Policy</Link>
            <Link href="/" className="text-primary hover:underline">Shop as a Buyer →</Link>
          </div>
          <p className="text-xs text-gray-400">© 2026 Tinted Sellers. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
