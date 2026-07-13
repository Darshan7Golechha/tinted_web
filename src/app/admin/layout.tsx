import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { 
  LayoutDashboard, 
  Users, 
  FileCheck, 
  ShieldAlert, 
  ShieldCheck, 
  History, 
  ArrowLeft, 
  Settings, 
  Banknote,
  Scale
} from "lucide-react";

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default async function AdminLayout({ children }: AdminLayoutProps) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirect=/admin");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, email")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    redirect("/");
  }

  const menuItems = [
    { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { label: "User Management", href: "/admin/users", icon: Users },
    { label: "KYC Review Queue", href: "/admin/kyc", icon: FileCheck },
    { label: "Payout Operations", href: "/admin/payouts", icon: Banknote },
    { label: "Review Moderation", href: "/admin/reviews", icon: ShieldAlert },
    { label: "Disputes Queue", href: "/admin/disputes", icon: Scale },
    { label: "Team & Invites", href: "/admin/team", icon: ShieldCheck },
    { label: "Audit Logs", href: "/admin/audit", icon: History },
  ];

  return (
    <div className="min-h-screen flex bg-gray-50/50">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-white flex flex-col shrink-0">
        {/* Brand Header */}
        <div className="h-16 flex items-center px-6 border-b bg-gray-900 text-white">
          <Link href="/admin" className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-indigo-400 animate-spin" style={{ animationDuration: '6s' }} />
            <span className="font-extrabold text-sm tracking-wider uppercase font-display">
              Tinted Admin
            </span>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-grow p-4 space-y-1">
          {menuItems.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="flex items-center gap-3 px-4 py-3 text-xs font-bold text-gray-600 hover:text-indigo-600 hover:bg-indigo-50/40 rounded-xl transition-all"
            >
              <item.icon className="h-4.5 w-4.5" />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        {/* Footer info */}
        <div className="p-4 border-t bg-gray-50/50 space-y-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-gray-900 truncate">{profile.full_name || "Admin User"}</p>
            <p className="text-[10px] text-gray-400 font-medium truncate mt-0.5">{profile.email}</p>
          </div>
          <Link
            href="/"
            className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-950 font-bold transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Exit to Storefront</span>
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-grow flex flex-col min-w-0">
        {/* Header */}
        <header className="h-16 border-b bg-white flex items-center justify-between px-8 shrink-0">
          <div>
            <span className="text-xs font-bold text-indigo-600 uppercase tracking-widest bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-150/10">
              Operations Center
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
              Live Monitor Active
            </span>
          </div>
        </header>

        {/* Canvas */}
        <main className="flex-grow p-8 overflow-y-auto max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
