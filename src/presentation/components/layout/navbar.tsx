"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search, ShoppingCart, User, Menu, X, Sparkles, MessageSquare } from "lucide-react";
import { Button } from "@/presentation/components/ui/button";

export function Navbar() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState<number | null>(null);
  const [unreadCount, setUnreadCount] = useState<number | null>(null);
  const router = useRouter();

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

  return (
    <nav className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex-shrink-0 flex items-center">
            <Link href="/" className="font-display text-2xl font-bold tracking-tighter text-primary">
              TINTED
            </Link>
          </div>

          {/* Search Bar - Desktop */}
          <div className="hidden md:flex flex-1 max-w-lg mx-8">
            <form onSubmit={handleSearch} className="relative w-full">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-gray-400" />
              </div>
              <input
                type="text"
                className="block w-full pl-10 pr-3 py-2 border border-gray-200 rounded-full bg-gray-50 text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                placeholder="Search for handmade gifts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </form>
          </div>

          {/* Right Section */}
          <div className="hidden md:flex items-center gap-2">
            <Link href="/quiz">
              <Button variant="ghost" size="sm" className="font-semibold text-primary flex items-center gap-1.5 hover:text-primary/80">
                <Sparkles className="h-4 w-4" />
                Gift Finder
              </Button>
            </Link>
            <Link href="/corporate">
              <Button variant="ghost" size="sm" className="font-semibold text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50/50">
                Corporate Gifts
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button variant="ghost" size="sm" className="font-medium text-gray-600">
                Sell
              </Button>
            </Link>
            <Link href="/chats">
              <Button variant="ghost" size="icon" className="text-gray-600 relative">
                <MessageSquare className="h-5 w-5" />
                {unreadCount !== null && unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-[9px] font-bold text-white ring-2 ring-white animate-in scale-in duration-300">
                    {unreadCount}
                  </span>
                )}
              </Button>
            </Link>
            <Link href="/cart">
              <Button variant="ghost" size="icon" className="text-gray-600 relative">
                <ShoppingCart className="h-5 w-5" />
                {cartCount !== null && cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white ring-2 ring-white animate-in scale-in duration-300">
                    {cartCount}
                  </span>
                )}
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="ghost" size="icon" className="text-gray-600">
                <User className="h-5 w-5" />
              </Button>
            </Link>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none"
            >
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="md:hidden bg-white border-b px-4 pt-2 pb-6 space-y-4">
          <form onSubmit={handleSearch} className="relative w-full">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-gray-400" />
            </div>
            <input
              type="text"
              className="block w-full pl-10 pr-3 py-2 border border-gray-200 rounded-lg bg-gray-50 text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </form>
          <div className="flex flex-col gap-2">
            <Link href="/" className="px-3 py-2 text-base font-medium text-gray-700 hover:bg-gray-50 rounded-md">Home</Link>
            <Link href="/search" className="px-3 py-2 text-base font-medium text-gray-700 hover:bg-gray-50 rounded-md">Shop All</Link>
            <Link href="/cart" className="px-3 py-2 text-base font-medium text-gray-700 hover:bg-gray-50 rounded-md flex items-center justify-between">
              <span>Shopping Cart</span>
              {cartCount !== null && cartCount > 0 && (
                <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                  {cartCount}
                </span>
              )}
            </Link>
            <Link href="/chats" className="px-3 py-2 text-base font-medium text-gray-700 hover:bg-gray-50 rounded-md flex items-center justify-between">
              <span>Messages</span>
              {unreadCount !== null && unreadCount > 0 && (
                <span className="bg-indigo-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                  {unreadCount}
                </span>
              )}
            </Link>
            <Link href="/quiz" className="px-3 py-2 text-base font-semibold text-primary hover:bg-primary/5 rounded-md flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              Gift Finder
            </Link>
            <Link href="/dashboard" className="px-3 py-2 text-base font-medium text-gray-700 hover:bg-gray-50 rounded-md">Become a Seller</Link>
            <hr />
            <Link href="/login" className="px-3 py-2 text-base font-medium text-gray-700 hover:bg-gray-50 rounded-md">Sign In</Link>
          </div>
        </div>
      )}
    </nav>
  );
}
