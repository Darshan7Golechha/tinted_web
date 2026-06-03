import { 
  Users, 
  ShoppingBag, 
  TrendingUp, 
  Package,
  ArrowUpRight,
  Plus
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import Link from "next/link";

export const metadata = {
  title: "Dashboard Overview | Tinted",
};

import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { AlertTriangle } from "lucide-react";

export default async function DashboardOverview() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  let kycStatus = "unstarted";
  let storeName = "Artisan";
  let storeSlug = "";

  if (user) {
    const { data } = await supabase
      .from("seller_profiles")
      .select("kyc_status, store_name, store_slug")
      .eq("id", user.id)
      .single();
    if (data) {
      kycStatus = data.kyc_status;
      if (data.store_name) storeName = data.store_name;
      storeSlug = data.store_slug || "";
    }
  }

  const stats = [
    { name: "Total Sales", value: "₹0", icon: TrendingUp, trend: "+0%" },
    { name: "Total Orders", value: "0", icon: ShoppingBag, trend: "+0%" },
    { name: "Active Products", value: "0", icon: Package, trend: "+0%" },
    { name: "Followers", value: "0", icon: Users, trend: "+0%" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Welcome back, {storeName}!</h1>
          <p className="text-gray-500 mt-1">Here&apos;s what&apos;s happening with your shop today.</p>
        </div>
        <div className="flex gap-4">
          <Link href="/dashboard/products/new">
            <Button className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              New Product
            </Button>
          </Link>
        </div>
      </div>

      {kycStatus !== "approved" && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3 items-start">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-amber-900">
              {kycStatus === "submitted" ? "KYC Review Pending" : "Complete KYC Verification"}
            </h3>
            <p className="text-sm text-amber-700 mt-1">
              {kycStatus === "submitted" 
                ? "Your KYC documents are currently under review. You will not be able to publish products until they are approved." 
                : "You need to complete your KYC verification before you can publish products on Tinted."}
            </p>
            {kycStatus !== "submitted" && (
              <Link href="/dashboard/kyc" className="text-sm font-semibold text-indigo-600 mt-2 inline-block hover:underline">
                Complete Verification &rarr;
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <div key={stat.name} className="bg-white p-6 rounded-xl border shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-primary/5 rounded-lg">
                <stat.icon className="h-6 w-6 text-primary" />
              </div>
              <span className="text-xs font-medium text-green-600 flex items-center bg-green-50 px-2 py-1 rounded-full">
                {stat.trend}
                <ArrowUpRight className="h-3 w-3 ml-0.5" />
              </span>
            </div>
            <p className="text-sm font-medium text-gray-500">{stat.name}</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Placeholder for Recent Activity/Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-xl border shadow-sm p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Recent Sales</h3>
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="p-4 bg-gray-50 rounded-full mb-4">
              <ShoppingBag className="h-8 w-8 text-gray-300" />
            </div>
            <p className="text-gray-500 font-medium">No sales recorded yet</p>
            <p className="text-sm text-gray-400 mt-1">When you make a sale, it will appear here.</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border shadow-sm p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <Link href="/dashboard/products/new" className="block p-3 rounded-lg border hover:bg-gray-50 transition-colors">
              <p className="text-sm font-bold text-gray-900">Add a new product</p>
              <p className="text-xs text-gray-500">Expand your shop catalog</p>
            </Link>
            <Link href="/dashboard/catalog" className="block p-3 rounded-lg border hover:bg-gray-50 transition-colors">
              <p className="text-sm font-bold text-gray-900">Manage catalog</p>
              <p className="text-xs text-gray-500">Upload your PDF product catalog</p>
            </Link>
            {storeSlug ? (
              <Link href={`/shop/${storeSlug}`} target="_blank" className="block p-3 rounded-lg border hover:bg-gray-50 transition-colors">
                <p className="text-sm font-bold text-gray-900">View storefront</p>
                <p className="text-xs text-gray-500">See how buyers see your shop</p>
              </Link>
            ) : (
              <button disabled className="w-full text-left p-3 rounded-lg border opacity-50 cursor-not-allowed">
                <p className="text-sm font-bold text-gray-900">View storefront</p>
                <p className="text-xs text-gray-500">Set up your shop slug first</p>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
