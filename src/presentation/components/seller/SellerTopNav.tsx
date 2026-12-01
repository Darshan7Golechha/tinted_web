"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { Search, Menu, LogOut, Store, Settings, ShieldCheck, Package, ShoppingBag, Loader2, X, User } from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import NotificationsPanel from "./NotificationsPanel";
import { createClient } from "@/infrastructure/supabase/client";

interface Props {
  onOpenMobileSidebar?: () => void;
}

export default function SellerTopNav({ onOpenMobileSidebar }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();

  const [userEmail, setUserEmail] = useState("");
  const [storeName, setStoreName] = useState("Artisan");
  const [storeSlug, setStoreSlug] = useState("");
  const [initials, setInitials] = useState("A");
  
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<{ products: any[]; orders: any[] }>({ products: [], orders: [] });
  const [isSearching, setIsSearching] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const profileRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  // Fetch current seller profile
  useEffect(() => {
    async function loadUserData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserEmail(user.email || "");
        const { data: seller } = await supabase
          .from("seller_profiles")
          .select("store_name, store_slug")
          .eq("id", user.id)
          .single();

        if (seller) {
          const name = seller.store_name || "Artisan Shop";
          setStoreName(name);
          setStoreSlug(seller.store_slug || "");
          const words = name.trim().split(" ");
          setInitials(words.length > 1 ? `${words[0][0]}${words[1][0]}`.toUpperCase() : name.substring(0, 2).toUpperCase());
        } else {
          setInitials(user.email?.substring(0, 2).toUpperCase() || "A");
        }
      }
    }
    loadUserData();
  }, []);

  // Close menus on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setIsProfileMenuOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced search
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults({ products: [], orders: [] });
      setIsSearchOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(`/api/seller/search?q=${encodeURIComponent(searchQuery)}`);
        if (res.ok) {
          const json = await res.json();
          setSearchResults(json);
          setIsSearchOpen(true);
        }
      } catch (e) {
        console.error("Seller search error:", e);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <header className="h-16 bg-white border-b flex items-center justify-between px-4 sm:px-6 md:px-8 z-20 shrink-0 gap-3">
      {/* Left: Mobile Hamburger & Seller Logo (Navigates to /dashboard) */}
      <div className="flex items-center gap-3 md:hidden">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="p-2 -ml-2 text-gray-600 hover:text-gray-900 rounded-xl hover:bg-gray-100 transition-colors"
          aria-label="Open mobile menu"
        >
          <Menu className="h-6 w-6" />
        </button>
        <Link href="/dashboard" className="flex items-center gap-2 font-display text-xl font-bold tracking-tighter text-primary">
          TINTED
        </Link>
      </div>

      {/* Right Header Actions */}
      <div className="flex items-center gap-3 ml-auto">
        {/* Real Notifications Panel */}
        <NotificationsPanel />

        {/* Profile Avatar & Dropdown Menu */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
            className="flex items-center gap-2 p-1 rounded-full hover:bg-gray-100 transition-colors border border-transparent hover:border-gray-200"
            aria-label="Open profile menu"
          >
            <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20 shrink-0 shadow-2xs">
              <span className="text-xs font-bold text-primary">{initials}</span>
            </div>
          </button>

          {/* Profile Dropdown Menu */}
          {isProfileMenuOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-gray-200 z-50 p-2 space-y-1 animate-in fade-in slide-in-from-top-2 duration-150">
              {/* User Details Box */}
              <div className="p-3 bg-gray-50/80 rounded-xl space-y-0.5 border border-gray-100">
                <p className="text-xs font-bold text-gray-900 truncate">{storeName}</p>
                <p className="text-[11px] text-gray-500 truncate">{userEmail}</p>
              </div>

              <div className="pt-1 space-y-0.5">
                {storeSlug && (
                  <Link
                    href={`/shop/${storeSlug}`}
                    target="_blank"
                    onClick={() => setIsProfileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
                  >
                    <Store className="w-4 h-4 text-indigo-600" />
                    <span>View Public Storefront</span>
                  </Link>
                )}

                <Link
                  href="/dashboard/settings"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  <Settings className="w-4 h-4 text-gray-500" />
                  <span>Shop Settings</span>
                </Link>

                <Link
                  href="/dashboard/kyc"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>KYC Verification</span>
                </Link>
              </div>

              <div className="pt-1 border-t border-gray-100">
                <button
                  onClick={handleSignOut}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
