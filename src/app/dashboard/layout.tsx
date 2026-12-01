"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { 
  LayoutDashboard, 
  Package, 
  ShoppingBag, 
  Settings, 
  LogOut,
  BookOpen,
  MessageSquare,
  BarChart3,
  X
} from "lucide-react";
import SellerTopNav from "@/presentation/components/seller/SellerTopNav";
import { createClient } from "@/infrastructure/supabase/client";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Close mobile sidebar on route change
  useEffect(() => {
    setIsMobileSidebarOpen(false);
  }, [pathname]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const navItems = [
    { name: "Overview", href: "/dashboard", icon: LayoutDashboard },
    { name: "Products", href: "/dashboard/products", icon: Package },
    { name: "Orders", href: "/dashboard/orders", icon: ShoppingBag },
    { name: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
    { name: "Catalog", href: "/dashboard/catalog", icon: BookOpen },
    { name: "Chats", href: "/dashboard/chats", icon: MessageSquare },
  ];

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 bg-white border-r flex-col shrink-0">
        <div className="p-6 border-b">
          <Link href="/dashboard" className="font-display text-2xl font-bold tracking-tighter text-primary">
            TINTED
          </Link>
          <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mt-1 font-medium">
            Artisan Portal
          </p>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-xl transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary font-bold"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                }`}
              >
                <item.icon className={`h-5 w-5 ${isActive ? "text-primary" : "text-gray-500"}`} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t">
          <Link href="/" className="flex w-full items-center gap-3 px-3 py-2 text-xs font-semibold rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900 mb-1">
            <span>← Back to Storefront</span>
          </Link>
          <button 
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut className="h-5 w-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay Drawer (Screen < md) */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-[9999] flex md:hidden">
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300 z-[9999]"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
          <div className="relative z-[10000] flex flex-col w-full max-w-xs h-full bg-white shadow-2xl p-6 overflow-y-auto animate-in slide-in-from-left duration-300 justify-between">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-gray-100 mb-6">
                <div>
                  <Link href="/dashboard" className="font-display text-2xl font-bold tracking-tighter text-primary" onClick={() => setIsMobileSidebarOpen(false)}>
                    TINTED
                  </Link>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mt-0.5 font-medium">
                    Artisan Portal
                  </p>
                </div>
                <button 
                  type="button"
                  onClick={() => setIsMobileSidebarOpen(false)} 
                  className="p-2 -mr-2 text-gray-400 hover:text-gray-700 rounded-xl hover:bg-gray-100 transition-colors"
                  aria-label="Close menu"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <nav className="flex flex-col space-y-1">
                {navItems.map((item) => {
                  const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setIsMobileSidebarOpen(false)}
                      className={`flex items-center gap-3 px-3.5 py-3 text-sm font-medium rounded-xl transition-colors ${
                        isActive
                          ? "bg-primary/10 text-primary font-bold"
                          : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                      }`}
                    >
                      <item.icon className={`h-5 w-5 ${isActive ? "text-primary" : "text-gray-500"}`} />
                      {item.name}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="pt-4 border-t border-gray-100 space-y-2">
              <Link 
                href="/" 
                className="flex items-center gap-2 text-xs font-semibold text-gray-500 hover:text-gray-800 px-3 py-2"
                onClick={() => setIsMobileSidebarOpen(false)}
              >
                <span>← Return to Consumer Shop</span>
              </Link>
              <button 
                onClick={handleSignOut}
                className="flex w-full items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-xl text-red-600 hover:bg-red-50 transition-colors text-left"
              >
                <LogOut className="h-4.5 w-4.5" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Dynamic Responsive Header */}
        <SellerTopNav onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)} />

        {/* Content Container - Responsive Padding */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}

