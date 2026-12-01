import { 
  Users, 
  ShoppingBag, 
  TrendingUp, 
  Package,
  ArrowUpRight,
  Plus,
  AlertTriangle,
  Star,
  Clock,
  ExternalLink,
  ChevronRight,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  FileText
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import Link from "next/link";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
  title: "Dashboard Overview | Tinted Artisan Portal",
};

export default async function DashboardOverview() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  let kycStatus = "unstarted";
  let storeName = "Artisan";
  let storeSlug = "";
  let totalSales = 0;
  let totalOrdersCount = 0;
  let activeProductsCount = 0;
  let avgRating = 0;
  let totalReviewsCount = 0;
  let recentSales: any[] = [];
  let pendingOrdersCount = 0;

  if (user) {
    // 1. Seller profile info
    const { data: seller } = await supabase
      .from("seller_profiles")
      .select("kyc_status, store_name, store_slug, total_sales")
      .eq("id", user.id)
      .single();

    if (seller) {
      kycStatus = seller.kyc_status ?? "unstarted";
      storeName = seller.store_name || "Artisan";
      storeSlug = seller.store_slug || "";
      totalSales = seller.total_sales || 0;
    }

    // 2. Count active published products
    const { count: prodCount } = await supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("seller_id", user.id)
      .eq("is_published", true)
      .eq("is_archived", false);

    activeProductsCount = prodCount || 0;

    // 3. Combined Vendor & Product Reviews Rating
    const [vendorRevRes, prodRevRes] = await Promise.all([
      supabase
        .from("vendor_reviews")
        .select("rating")
        .eq("seller_id", user.id)
        .eq("moderation_status", "approved")
        .eq("is_removed", false),
      supabase
        .from("product_reviews")
        .select("rating, products!inner(seller_id)")
        .eq("products.seller_id", user.id)
        .eq("moderation_status", "approved")
        .eq("is_removed", false),
    ]);

    const allRatings = [
      ...(vendorRevRes.data || []).map((r: any) => Number(r.rating)),
      ...(prodRevRes.data || []).map((r: any) => Number(r.rating)),
    ];

    if (allRatings.length > 0) {
      totalReviewsCount = allRatings.length;
      avgRating = allRatings.reduce((sum: number, r: number) => sum + r, 0) / allRatings.length;
    }

    // 4. Seller orders (real query joining seller orders and items)
    const { data: sellerOrders } = await supabase
      .from("orders")
      .select(`
        id,
        status,
        total_price,
        created_at,
        buyer_id,
        profiles:buyer_id (
          full_name,
          email
        ),
        order_items (
          id,
          quantity,
          unit_price,
          products (
            title,
            thumbnail_url
          )
        )
      `)
      .eq("seller_id", user.id)
      .order("created_at", { ascending: false });

    if (sellerOrders && sellerOrders.length > 0) {
      totalOrdersCount = sellerOrders.length;

      // Calculate total sales for non-cancelled orders
      const validOrders = sellerOrders.filter(
        (o: any) => o.status !== "cancelled" && o.status !== "refunded"
      );
      
      const calculatedSales = validOrders.reduce(
        (sum: number, o: any) => sum + Number(o.total_price || 0),
        0
      );

      totalSales = calculatedSales;

      // Pending / actionable orders count (paid or processing)
      pendingOrdersCount = sellerOrders.filter(
        (o: any) => o.status === "paid" || o.status === "processing"
      ).length;

      // Recent 5 sales
      recentSales = sellerOrders.slice(0, 5).map((order: any) => {
        const firstItem = order.order_items?.[0];
        const itemTitle = firstItem?.products?.title 
          ? (order.order_items.length > 1 
              ? `${firstItem.products.title} +${order.order_items.length - 1} more` 
              : firstItem.products.title)
          : "Artisan Product";
        const thumbnailUrl = firstItem?.products?.thumbnail_url;
        const prof = Array.isArray(order.profiles) ? order.profiles[0] : order.profiles;
        const buyerName = prof?.full_name || "Customer";

        return {
          id: order.id,
          shortId: order.id.substring(0, 8).toUpperCase(),
          productTitle: itemTitle,
          thumbnailUrl,
          buyerName,
          amount: Number(order.total_price),
          status: order.status,
          date: order.created_at,
        };
      });
    }

    // 5. Query recent bulk requests for seller
    const { data: recentBulkRequests } = await supabase
      .from("bulk_requests")
      .select("id, status, quantity, created_at, chat_id, products(title)")
      .eq("seller_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5);
  }

  const stats = [
    {
      name: "Total Sales",
      value: `₹${totalSales.toLocaleString("en-IN")}`,
      subtitle: `${totalOrdersCount} total orders`,
      icon: TrendingUp,
      accent: "bg-emerald-50 text-emerald-600 border-emerald-100",
      pill: "Verified",
      pillStyle: "bg-emerald-50 text-emerald-700 border-emerald-200"
    },
    {
      name: "Total Orders",
      value: totalOrdersCount.toString(),
      subtitle: `${pendingOrdersCount} requiring action`,
      icon: ShoppingBag,
      accent: "bg-indigo-50 text-indigo-600 border-indigo-100",
      pill: pendingOrdersCount > 0 ? `${pendingOrdersCount} New` : "Active",
      pillStyle: pendingOrdersCount > 0 ? "bg-amber-50 text-amber-700 border-amber-200 font-bold" : "bg-gray-50 text-gray-600 border-gray-200"
    },
    {
      name: "Active Products",
      value: activeProductsCount.toString(),
      subtitle: "Published on store",
      icon: Package,
      accent: "bg-purple-50 text-purple-600 border-purple-100",
      pill: "Catalog",
      pillStyle: "bg-purple-50 text-purple-700 border-purple-200"
    },
    {
      name: "Store Rating",
      value: avgRating > 0 ? `${avgRating.toFixed(1)} ★` : "New Store",
      subtitle: totalReviewsCount > 0 ? `From ${totalReviewsCount} reviews` : "No reviews yet",
      icon: Star,
      accent: "bg-amber-50 text-amber-600 border-amber-100",
      pill: "Rating",
      pillStyle: "bg-amber-50 text-amber-700 border-amber-200"
    },
  ];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "paid":
        return <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">New Order</span>;
      case "processing":
        return <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">Processing</span>;
      case "shipped":
        return <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">Shipped</span>;
      case "delivered":
      case "completed":
        return <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">Delivered</span>;
      case "cancelled":
        return <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">Cancelled</span>;
      default:
        return <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-gray-50 text-gray-700 border border-gray-200">{status}</span>;
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-8">
      {/* Welcome Banner Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-stone-900 via-stone-800 to-indigo-950 rounded-3xl p-6 sm:p-8 text-white shadow-lg">
        <div className="absolute right-0 top-0 -mr-12 -mt-12 w-64 h-64 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold text-amber-300 border border-white/10">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Artisan Portal</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight">
              Welcome back, {storeName}!
            </h1>
            <p className="text-stone-300 text-xs sm:text-sm max-w-xl">
              Track store performance, fulfill incoming customer orders, and manage your artisan listings.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link href="/dashboard/products/new">
              <Button className="bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold rounded-xl text-xs sm:text-sm py-2.5 px-4 shadow-sm border border-amber-300 transition-all flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Add New Product
              </Button>
            </Link>
            {storeSlug && (
              <Link href={`/shop/${storeSlug}`} target="_blank">
                <Button variant="outline" className="bg-white/10 hover:bg-white/20 text-white border-white/20 rounded-xl text-xs sm:text-sm py-2.5 px-4 flex items-center gap-1.5">
                  <ExternalLink className="h-3.5 w-3.5" />
                  View Storefront
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* KYC Alert Header */}
      {kycStatus !== "approved" && (
        <div className="bg-amber-50/90 border border-amber-200/80 rounded-2xl p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between shadow-2xs">
          <div className="flex gap-3.5 items-start">
            <div className="p-2.5 bg-amber-100/80 rounded-xl text-amber-700 shrink-0 mt-0.5 sm:mt-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-amber-950">
                {kycStatus === "submitted" ? "KYC Review Underway" : "Complete Verification to Unlock Full Features"}
              </h3>
              <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                {kycStatus === "submitted" 
                  ? "Your identity verification documents are under review. You will receive an update shortly." 
                  : "Submit your business details and KYC verification documents to receive direct payouts."}
              </p>
            </div>
          </div>
          {kycStatus !== "submitted" && (
            <Link href="/dashboard/kyc" className="shrink-0">
              <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold px-4">
                Complete Verification &rarr;
              </Button>
            </Link>
          )}
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((stat) => (
          <div 
            key={stat.name} 
            className="bg-white p-6 rounded-2xl border border-gray-150 shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-xl border ${stat.accent}`}>
                  <stat.icon className="h-5 w-5" />
                </div>
                <span className={`text-xxs font-bold px-2.5 py-0.5 rounded-full border ${stat.pillStyle}`}>
                  {stat.pill}
                </span>
              </div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{stat.name}</p>
              <p className="text-2xl sm:text-3xl font-extrabold text-gray-900 font-display mt-1">{stat.value}</p>
            </div>
            <p className="text-xs font-medium text-gray-500 mt-3 pt-3 border-t border-gray-100 flex items-center gap-1">
              <Clock className="w-3 h-3 text-gray-400" />
              {stat.subtitle}
            </p>
          </div>
        ))}
      </div>

      {/* Recent Activity & Quick Actions Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Sales Table */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-150 shadow-2xs p-6 space-y-6">
          <div className="flex items-center justify-between border-b pb-4 border-gray-100">
            <div>
              <h3 className="text-lg font-bold text-gray-900 font-display">Recent Sales & Orders</h3>
              <p className="text-xs text-gray-500 mt-0.5">Real-time breakdown of recent purchases for your shop</p>
            </div>
            {recentSales.length > 0 && (
              <Link href="/dashboard/orders" className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1">
                View All Orders <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          {recentSales.length > 0 ? (
            <div className="divide-y divide-gray-100 overflow-x-auto">
              {recentSales.map((sale) => (
                <div key={sale.id} className="py-3.5 flex items-center justify-between gap-4 min-w-[480px]">
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className="w-11 h-11 rounded-xl bg-gray-100 border border-gray-200 overflow-hidden shrink-0">
                      {sale.thumbnailUrl ? (
                        <img src={sale.thumbnailUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400">
                          <Package className="w-5 h-5" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-gray-900 truncate leading-snug">{sale.productTitle}</p>
                      <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                        <span className="font-semibold text-gray-700">Buyer: {sale.buyerName}</span>
                        <span>•</span>
                        <span className="text-gray-400">{new Date(sale.date).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 text-right">
                    <div>
                      <p className="text-sm font-extrabold text-gray-900 font-display">₹{sale.amount}</p>
                      <p className="text-[10px] font-mono text-gray-400">#{sale.shortId}</p>
                    </div>
                    <div className="min-w-[85px] text-right">
                      {getStatusBadge(sale.status)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-14 text-center border-2 border-dashed border-gray-100 rounded-2xl bg-gray-50/50">
              <div className="p-4 bg-white rounded-full shadow-2xs mb-3 border">
                <ShoppingBag className="h-7 w-7 text-gray-300" />
              </div>
              <p className="text-gray-700 font-bold text-sm">No sales recorded yet</p>
              <p className="text-xs text-gray-400 mt-1 max-w-sm">When customers place orders for your artisan products, they will automatically appear here.</p>
              <Link href="/dashboard/products/new" className="mt-5">
                <Button size="sm" className="rounded-xl text-xs font-semibold">
                  Add Your First Product
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Quick Actions & Store Management Sidebar */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-gray-150 shadow-2xs p-6 space-y-4">
            <h3 className="text-lg font-bold text-gray-900 font-display">Quick Management</h3>

            <div className="space-y-2.5">
              <Link href="/dashboard/products/new" className="flex items-center justify-between p-3.5 rounded-xl border border-gray-150 hover:border-indigo-200 hover:bg-indigo-50/40 transition-all group">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg group-hover:bg-indigo-100 transition-colors">
                    <Plus className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-900">Add New Product</p>
                    <p className="text-[11px] text-gray-500">Expand your shop catalog</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all" />
              </Link>

              <Link href="/dashboard/orders" className="flex items-center justify-between p-3.5 rounded-xl border border-gray-150 hover:border-indigo-200 hover:bg-indigo-50/40 transition-all group">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg group-hover:bg-emerald-100 transition-colors">
                    <ShoppingBag className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-900">Fulfill Orders</p>
                    <p className="text-[11px] text-gray-500">{pendingOrdersCount} orders waiting</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all" />
              </Link>

              <Link href="/chats" className="flex items-center justify-between p-3.5 rounded-xl border border-gray-150 hover:border-purple-200 hover:bg-purple-50/40 transition-all group">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-50 text-purple-600 rounded-lg group-hover:bg-purple-100 transition-colors">
                    <Package className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-900">Bulk Requests & Quotes</p>
                    <p className="text-[11px] text-gray-500">Negotiate bulk orders in Messages</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-purple-600 group-hover:translate-x-0.5 transition-all" />
              </Link>

              <Link href="/dashboard/settings" className="flex items-center justify-between p-3.5 rounded-xl border border-gray-150 hover:border-indigo-200 hover:bg-indigo-50/40 transition-all group">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-50 text-purple-600 rounded-lg group-hover:bg-purple-100 transition-colors">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-900">Store Profile & Settings</p>
                    <p className="text-[11px] text-gray-500">Update logo, bio & contact</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-purple-600 group-hover:translate-x-0.5 transition-all" />
              </Link>

              <Link href="/dashboard/catalog" className="flex items-center justify-between p-3.5 rounded-xl border border-gray-150 hover:border-indigo-200 hover:bg-indigo-50/40 transition-all group">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-amber-50 text-amber-600 rounded-lg group-hover:bg-amber-100 transition-colors">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-900">PDF Product Catalog</p>
                    <p className="text-[11px] text-gray-500">Manage downloadable catalog</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-amber-600 group-hover:translate-x-0.5 transition-all" />
              </Link>
            </div>
          </div>

          <div className="bg-gradient-to-br from-indigo-900 to-stone-900 rounded-2xl p-6 text-white space-y-3 shadow-md">
            <div className="flex items-center gap-2 text-amber-400">
              <ShieldCheck className="w-5 h-5" />
              <h4 className="font-bold text-sm">Artisan Store Verification</h4>
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">
              Verified sellers get a trusted badge on their products and rank higher in search discovery.
            </p>
            <Link href="/dashboard/kyc" className="inline-block pt-1">
              <span className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1">
                View Verification Status &rarr;
              </span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

