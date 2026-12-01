"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Building2, 
  Heart, 
  ArrowLeft, 
  Menu, 
  X,
  Package,
  FileText,
  UserCheck
} from "lucide-react";
import { createPortal } from "react-dom";
import { createClient } from "@/infrastructure/supabase/client";

export function CorporateNavbar() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    setMounted(true);
    async function loadUser() {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);

      if (user) {
        const { data: prof } = await supabase
          .from("buyer_profiles")
          .select("full_name, avatar_url")
          .eq("id", user.id)
          .single();
        if (prof) setProfile(prof);
      }
    }
    loadUser();
  }, [supabase]);

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#1C1714] text-stone-100 border-b border-stone-800 shadow-md">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 relative">
            
            {/* Left: Mobile Menu Toggle */}
            <div className="lg:hidden flex items-center">
              <button
                type="button"
                onClick={() => setIsMobileNavOpen(true)}
                className="p-2 rounded-xl text-stone-300 hover:text-white hover:bg-stone-800 transition-colors"
                aria-label="Open menu"
              >
                <Menu className="h-6 w-6" />
              </button>
            </div>

            {/* Logo: TINTED CORPORATE */}
            <div className="flex items-center gap-3">
              <Link href="/corporate" className="flex items-center gap-2 group">
                <span className="font-display text-2xl font-black tracking-tighter text-white">
                  TINTED
                </span>
                <span className="bg-[#C04A28] text-white font-extrabold text-[10px] uppercase tracking-widest px-2.5 py-0.5 rounded-full shadow-2xs">
                  CORPORATE
                </span>
              </Link>
            </div>

            {/* Middle Links - Desktop */}
            <nav className="hidden lg:flex items-center gap-8 text-xs font-bold text-stone-300 tracking-wide">
              <Link href="/corporate#catalog-section" className="hover:text-white transition-colors">
                Browse Catalog
              </Link>
              <Link href="/custom-requests/new?request_type=Corporate%20Gifts" className="hover:text-white transition-colors">
                Custom Orders
              </Link>
              <Link href="/corporate" className="hover:text-white transition-colors">
                Bulk Pricing & GST
              </Link>
            </nav>

            {/* Right Actions */}
            <div className="flex items-center gap-3">
              {/* Link back to Consumer Shop */}
              <Link
                href="/"
                className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-bold transition-all border border-stone-700"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-stone-400" />
                <span>Consumer Shop</span>
              </Link>

              {/* Wishlist */}
              <Link
                href="/wishlist"
                className="p-2 rounded-full text-stone-300 hover:text-white hover:bg-stone-800 transition-colors"
                title="Wishlist"
              >
                <Heart className="h-5 w-5" />
              </Link>

              {/* Profile Avatar Circle */}
              <div className="w-8.5 h-8.5 rounded-full bg-stone-800 border border-stone-700 text-stone-200 flex items-center justify-center font-bold text-xs shadow-2xs">
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover rounded-full" />
                ) : user?.email ? (
                  user.email.charAt(0).toUpperCase()
                ) : (
                  "D"
                )}
              </div>
            </div>

          </div>
        </div>
      </header>

      {/* Mobile Nav Drawer */}
      {mounted && isMobileNavOpen && createPortal(
        <div className="fixed inset-0 z-[9999] flex lg:hidden">
          <div 
            className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity duration-300 z-[9999]"
            onClick={() => setIsMobileNavOpen(false)}
          />
          <div className="relative flex flex-col w-[280px] max-w-[80vw] h-full bg-[#1C1714] text-white shadow-2xl z-[10000] p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-stone-800 pb-4">
              <div className="flex items-center gap-2">
                <span className="font-display text-xl font-bold text-white">TINTED</span>
                <span className="bg-[#C04A28] text-white text-[9px] font-bold px-2 py-0.5 rounded-full">CORPORATE</span>
              </div>
              <button onClick={() => setIsMobileNavOpen(false)} className="text-stone-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 font-bold text-sm">
              <Link href="/corporate" onClick={() => setIsMobileNavOpen(false)} className="block py-2 text-stone-300 hover:text-white">
                Browse Corporate Gifts
              </Link>
              <Link href="/custom-requests/new?request_type=Corporate%20Gifts" onClick={() => setIsMobileNavOpen(false)} className="block py-2 text-stone-300 hover:text-white">
                Request Custom Order
              </Link>
              <Link href="/" onClick={() => setIsMobileNavOpen(false)} className="block py-2 text-[#F4A261] hover:underline flex items-center gap-2">
                <ArrowLeft className="w-4 h-4" /> Switch to Consumer Shop
              </Link>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
