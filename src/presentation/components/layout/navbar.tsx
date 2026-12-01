"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { 
  Search, 
  ShoppingCart, 
  User, 
  Menu, 
  X, 
  MessageSquare, 
  PenTool, 
  Heart, 
  Package, 
  LogOut,
  Building2,
  Home,
  Grid
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { createClient } from "@/infrastructure/supabase/client";

export function Navbar() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState<number | null>(null);
  const [unreadCount, setUnreadCount] = useState<number | null>(null);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<{ full_name?: string; avatar_url?: string } | null>(null);
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const fetchUserProfile = async (userId: string) => {
    try {
      const { data } = await supabase
        .from("profiles")
        .select("full_name, avatar_url")
        .eq("id", userId)
        .single();
      if (data) setProfile(data);
    } catch (err) {
      console.error("Error fetching user profile:", err);
    }
  };

  useEffect(() => {
    setMounted(true);

    // Fetch initial auth user
    supabase.auth.getUser().then(({ data }) => {
      setUser(data?.user || null);
      if (data?.user?.id) fetchUserProfile(data.user.id);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
      if (session?.user?.id) fetchUserProfile(session.user.id);
      else setProfile(null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const fetchCartCount = async () => {
    try {
      const res = await fetch("/api/cart");
      if (res.ok) {
        const json = await res.json();
        if (json?.data) {
          const count = json.data.items.reduce((sum: number, item: any) => sum + (item.isAvailable ? item.quantity : 0), 0);
          setCartCount(count);
        }
      }
    } catch (err) {
      console.error("Error fetching cart count:", err);
    }
  };

  const fetchUnreadCount = async () => {
    try {
      const res = await fetch("/api/chats?limit=1");
      if (res.ok) {
        const json = await res.json();
        if (json?.meta) {
          setUnreadCount(json.meta.totalUnread);
        }
      }
    } catch (err) {
      console.error("Error fetching unread count:", err);
    }
  };

  useEffect(() => {
    fetchCartCount();
    fetchUnreadCount();

    const handleBadgeUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<{ type: "cart" | "chats" | "notifications" }>;
      const type = customEvent.detail?.type;
      if (type === "cart") {
        fetchCartCount();
      } else if (type === "chats") {
        fetchUnreadCount();
      }
    };

    window.addEventListener("tinted:badge-update", handleBadgeUpdate);
    return () => {
      window.removeEventListener("tinted:badge-update", handleBadgeUpdate);
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      setIsProfileMenuOpen(false);
      setIsMobileNavOpen(false);
      router.push("/login");
      router.refresh();
    } catch (err) {
      console.error("Error signing out:", err);
    }
  };

  return (
    <>
      <nav className="sticky top-0 z-40 w-full bg-[#FAF6F0]/95 backdrop-blur-md border-b border-[#F0E6DA] shadow-2xs">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 relative">
            {/* Left: Mobile hamburger menu button */}
            <div className="lg:hidden flex items-center">
              <button
                type="button"
                onClick={() => setIsMobileNavOpen(true)}
                className="inline-flex items-center justify-center p-2 rounded-xl text-stone-700 hover:text-stone-900 hover:bg-stone-200/50 focus:outline-none transition-colors"
                aria-label="Open navigation menu"
              >
                <Menu className="h-6 w-6" />
              </button>
            </div>

            {/* Logo */}
            <div className="absolute left-1/2 -translate-x-1/2 lg:static lg:translate-x-0 flex-shrink-0 flex items-center">
              <Link href="/" className="font-display text-2xl font-black tracking-tighter text-[#C04A28]">
                TINTED
              </Link>
            </div>

            {/* Search Bar - Tablet & Desktop */}
            <div className="hidden md:flex flex-1 max-w-xs lg:max-w-md mx-4 lg:mx-8">
              <form onSubmit={handleSearch} className="relative w-full">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Search className="h-4 w-4 text-stone-400" />
                </div>
                <input
                  type="text"
                  className="block w-full pl-10 pr-4 py-2 border border-[#E9DFD5] rounded-full bg-white text-sm text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#C04A28]/20 focus:border-[#C04A28] transition-all shadow-2xs"
                  placeholder="Search for handmade gifts..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </form>
            </div>

            {/* Right Section - Desktop */}
            <div className="hidden lg:flex items-center gap-3">
              {/* Wishlist Link */}
              <Link
                href="/wishlist"
                className="p-2 rounded-full text-stone-600 hover:text-[#C04A28] hover:bg-[#F3E8DC]/50 transition-colors"
                title="Wishlist"
              >
                <Heart className="h-5 w-5" />
              </Link>

              {/* Cart Link with Badge */}
              <Link
                href="/cart"
                className="p-2 rounded-full text-stone-600 hover:text-[#C04A28] hover:bg-[#F3E8DC]/50 transition-colors relative"
                title="Shopping Cart"
              >
                <ShoppingCart className="h-5 w-5" />
                {cartCount !== null && cartCount > 0 && (
                  <span className="absolute top-1 right-1 flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-[#C04A28] text-white text-[10px] font-bold shadow-2xs">
                    {cartCount}
                  </span>
                )}
              </Link>

              {/* Profile Avatar Button (Opens Drawer) */}
              <button
                type="button"
                onClick={() => setIsProfileMenuOpen(true)}
                className="p-1 rounded-full text-stone-600 hover:bg-[#F3E8DC]/50 transition-colors focus:outline-none relative"
                aria-label="Open profile menu drawer"
              >
                <div className="w-9 h-9 rounded-full bg-[#EFE4D8] border border-[#E0D3C4] text-[#6B5546] flex items-center justify-center font-bold text-xs shadow-2xs hover:border-[#C04A28] transition-colors relative overflow-hidden">
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt={profile.full_name || "Profile"} className="w-full h-full object-cover rounded-full" />
                  ) : user?.email ? (
                    user.email.charAt(0).toUpperCase()
                  ) : (
                    "D"
                  )}
                </div>
              </button>
            </div>

            {/* Right Section - Mobile & Tablet */}
            <div className="lg:hidden flex items-center gap-2">
              <Link href="/search" className="p-2 text-stone-600 hover:text-stone-900 rounded-md">
                <Search className="h-5 w-5" />
              </Link>
              
              {/* Profile Avatar Button (Opens Drawer) */}
              <button
                type="button"
                onClick={() => setIsProfileMenuOpen(true)}
                className="p-1 text-stone-600 hover:text-stone-900 rounded-full relative"
                aria-label="Open profile menu drawer"
              >
                <div className="w-8.5 h-8.5 rounded-full bg-[#EFE4D8] border border-[#E0D3C4] text-[#6B5546] flex items-center justify-center font-bold text-xs relative overflow-hidden">
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt={profile.full_name || "Profile"} className="w-full h-full object-cover rounded-full" />
                  ) : user?.email ? (
                    user.email.charAt(0).toUpperCase()
                  ) : (
                    "D"
                  )}
                </div>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Portaled Left Navigation Drawer (Mobile Hamburger) */}
      {mounted && isMobileNavOpen && createPortal(
        <div className="fixed inset-0 z-[9999] flex lg:hidden">
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300 z-[9999]"
            onClick={() => setIsMobileNavOpen(false)}
          />
          <div className="relative z-[10000] flex flex-col w-full max-w-xs h-full bg-white shadow-2xl p-6 overflow-y-auto animate-in slide-in-from-left duration-300 justify-between">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-gray-100 mb-6">
                <Link href="/" className="font-display text-2xl font-black tracking-tighter text-primary" onClick={() => setIsMobileNavOpen(false)}>
                  TINTED
                </Link>
                <button 
                  type="button"
                  onClick={() => setIsMobileNavOpen(false)} 
                  className="p-2 -mr-2 text-gray-400 hover:text-gray-700 rounded-xl hover:bg-gray-100 transition-colors"
                  aria-label="Close menu"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
              
              <nav className="flex flex-col space-y-1 text-sm font-semibold text-gray-800">
                <Link 
                  href="/" 
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 hover:text-primary transition-colors"
                  onClick={() => setIsMobileNavOpen(false)}
                >
                  <Home className="h-4.5 w-4.5 text-gray-400" />
                  <span>Home</span>
                </Link>

                <Link 
                  href="/search" 
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 hover:text-primary transition-colors"
                  onClick={() => setIsMobileNavOpen(false)}
                >
                  <Grid className="h-4.5 w-4.5 text-gray-400" />
                  <span>Shop & Categories</span>
                </Link>

                <Link 
                  href="/corporate" 
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-emerald-50 hover:text-emerald-700 text-emerald-800 transition-colors"
                  onClick={() => setIsMobileNavOpen(false)}
                >
                  <Building2 className="h-4.5 w-4.5 text-emerald-600" />
                  <span>Corporate Gifts</span>
                </Link>

                <Link 
                  href="/custom-requests/new" 
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-indigo-50 hover:text-indigo-700 text-indigo-800 transition-colors"
                  onClick={() => setIsMobileNavOpen(false)}
                >
                  <PenTool className="h-4.5 w-4.5 text-indigo-600" />
                  <span>Custom Request</span>
                </Link>

                <div className="my-2 border-t border-gray-100" />

                <Link 
                  href="/wishlist" 
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 hover:text-primary transition-colors"
                  onClick={() => setIsMobileNavOpen(false)}
                >
                  <Heart className="h-4.5 w-4.5 text-gray-400" />
                  <span>Wishlist</span>
                </Link>

                <Link 
                  href="/cart" 
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-gray-50 hover:text-primary transition-colors"
                  onClick={() => setIsMobileNavOpen(false)}
                >
                  <div className="flex items-center gap-3">
                    <ShoppingCart className="h-4.5 w-4.5 text-gray-400" />
                    <span>Shopping Cart</span>
                  </div>
                  {cartCount !== null && cartCount > 0 && (
                    <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                      {cartCount}
                    </span>
                  )}
                </Link>

                {user && (
                  <Link 
                    href="/orders" 
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 hover:text-primary transition-colors"
                    onClick={() => setIsMobileNavOpen(false)}
                  >
                    <Package className="h-4.5 w-4.5 text-gray-400" />
                    <span>My Orders</span>
                  </Link>
                )}
              </nav>
            </div>

            <div className="pt-4 border-t border-gray-100">
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 px-3 py-2.5 rounded-xl text-red-600 hover:bg-red-50 font-semibold transition-colors text-left text-sm"
                >
                  <LogOut className="h-4.5 w-4.5 text-red-500" />
                  <span>Logout</span>
                </button>
              ) : (
                <Link 
                  href="/login" 
                  className="flex items-center justify-center gap-2 w-full py-2.5 bg-[#C04A28] text-white rounded-xl font-bold text-sm shadow-xs"
                  onClick={() => setIsMobileNavOpen(false)}
                >
                  <User className="h-4 w-4" />
                  <span>Sign In / Register</span>
                </Link>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Portaled Right User Profile Drawer (Anchored to Right with z-[9999] above EVERYTHING) */}
      {mounted && isProfileMenuOpen && createPortal(
        <div className="fixed inset-0 z-[9999] flex justify-end">
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300 z-[9999]"
            onClick={() => setIsProfileMenuOpen(false)}
          />
          <div className="relative z-[10000] flex flex-col w-full max-w-xs h-full bg-white shadow-2xl p-6 overflow-y-auto animate-in slide-in-from-right duration-300">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm border border-indigo-200 overflow-hidden shrink-0">
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt={profile.full_name || "Profile"} className="w-full h-full object-cover rounded-full" />
                  ) : user?.email ? (
                    user.email.charAt(0).toUpperCase()
                  ) : (
                    <User className="h-5 w-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    {profile?.full_name || "My Account"}
                  </p>
                  <p className="text-sm font-bold text-gray-900 truncate max-w-[170px]">
                    {user?.email || "Guest User"}
                  </p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setIsProfileMenuOpen(false)} 
                className="p-2 -mr-2 text-gray-400 hover:text-gray-700 rounded-xl hover:bg-gray-100 transition-colors"
                aria-label="Close profile menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Focused Profile & Account Items */}
            <nav className="flex flex-col space-y-1 text-sm font-semibold text-gray-800 flex-1">

              <Link 
                href="/orders" 
                className="flex items-center gap-3 px-3.5 py-3 rounded-xl hover:bg-gray-50 hover:text-primary transition-colors"
                onClick={() => setIsProfileMenuOpen(false)}
              >
                <Package className="h-4.5 w-4.5 text-gray-400" />
                <span>My Orders</span>
              </Link>

              <Link 
                href="/wishlist" 
                className="flex items-center gap-3 px-3.5 py-3 rounded-xl hover:bg-gray-50 hover:text-primary transition-colors"
                onClick={() => setIsProfileMenuOpen(false)}
              >
                <Heart className="h-4.5 w-4.5 text-gray-400" />
                <span>Wishlist</span>
              </Link>

              <Link 
                href="/cart" 
                className="flex items-center justify-between px-3.5 py-3 rounded-xl hover:bg-gray-50 hover:text-primary transition-colors"
                onClick={() => setIsProfileMenuOpen(false)}
              >
                <div className="flex items-center gap-3">
                  <ShoppingCart className="h-4.5 w-4.5 text-gray-400" />
                  <span>Shopping Cart</span>
                </div>
                {cartCount !== null && cartCount > 0 && (
                  <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                    {cartCount}
                  </span>
                )}
              </Link>

              <Link 
                href="/chats" 
                className="flex items-center justify-between px-3.5 py-3 rounded-xl hover:bg-gray-50 hover:text-primary transition-colors"
                onClick={() => setIsProfileMenuOpen(false)}
              >
                <div className="flex items-center gap-3">
                  <MessageSquare className="h-4.5 w-4.5 text-gray-400" />
                  <span>Messages / Chats</span>
                </div>
                {unreadCount !== null && unreadCount > 0 && (
                  <span className="bg-indigo-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                    {unreadCount}
                  </span>
                )}
              </Link>

              <div className="my-2 border-t border-gray-100" />

              <Link 
                href="/dashboard" 
                className="flex items-center gap-3 px-3.5 py-3 rounded-xl hover:bg-amber-50 hover:text-amber-800 text-stone-700 transition-colors"
                onClick={() => setIsProfileMenuOpen(false)}
              >
                <Building2 className="h-4.5 w-4.5 text-amber-600" />
                <span>Artisan / Seller Portal</span>
              </Link>
            </nav>

            <div className="pt-4 border-t border-gray-100">
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 px-3.5 py-3 rounded-xl text-red-600 hover:bg-red-50 font-semibold transition-colors text-left text-sm"
                >
                  <LogOut className="h-4.5 w-4.5 text-red-500" />
                  <span>Logout</span>
                </button>
              ) : (
                <Link 
                  href="/login" 
                  className="flex items-center justify-center gap-2 w-full py-3 bg-[#C04A28] text-white rounded-xl font-bold text-sm shadow-xs"
                  onClick={() => setIsProfileMenuOpen(false)}
                >
                  <User className="h-4 w-4" />
                  <span>Login / Sign Up</span>
                </Link>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
