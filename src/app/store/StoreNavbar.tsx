"use client";

import Link from "next/link";
import { Button } from "@/presentation/components/ui/button";
import { usePathname } from "next/navigation";

interface StoreNavbarProps {
  isLoggedIn: boolean;
  isSeller: boolean;
}

export function StoreNavbar({ isLoggedIn, isSeller }: StoreNavbarProps) {
  const pathname = usePathname();

  // Hide the login button if we are on the login or signup onboarding pages
  const isAuthPage = pathname === "/store/login" || pathname === "/store/signup";

  return (
    <nav className="border-b bg-white sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-3">
            <Link href="/store" className="font-display text-2xl font-bold tracking-tighter text-primary">
              TINTED
            </Link>
            <span className="bg-gray-100 text-gray-800 text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">
              Sellers
            </span>
          </div>

          {!isAuthPage && (
            <div>
              {isLoggedIn && isSeller ? (
                <Link href="/dashboard">
                  <Button variant="primary" size="sm" className="font-bold">
                    Go to Dashboard
                  </Button>
                </Link>
              ) : (
                <Link href="/store/login">
                  <Button variant="outline" size="sm" className="font-bold border-gray-300 text-gray-700">
                    Seller Login
                  </Button>
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
