"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { 
  TrendingUp, 
  ShoppingBag, 
  Users, 
  DollarSign, 
  AlertTriangle, 
  FileCheck, 
  Loader2,
  RefreshCw,
  Wallet,
  Scale,
  ShieldCheck,
  Package,
  History,
  ArrowRight,
  ExternalLink,
  Clock,
  CheckCircle2
} from "lucide-react";
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  BarChart, 
  Bar 
} from "recharts";

interface Metrics {
  gmv: number;
  totalOrders: number;
  todayOrders: number;
  activeSellers: number;
  totalSellers: number;
  totalBuyers: number;
  totalProducts: number;
  openDisputes: number;
  pendingKYC: number;
  pendingCorporate: number;
  outstandingPayouts: number;
}

interface RecentOrder {
  id: string;
  createdAt: string;
  status: string;
  totalPrice: number;
  buyerName: string;
  buyerEmail: string;
}

interface RecentAuditLog {
  id: string;
  actionType: string;
  details: string;
  createdAt: string;
  adminName: string;
}

interface TrendItem {
  date: string;
  revenue: number;
  count: number;
}

interface CategoryItem {
  category: string;
  revenue: number;
}

interface DashboardData {
  metrics: Metrics;
  recentOrders: RecentOrder[];
  recentAuditLogs: RecentAuditLog[];
  trends: TrendItem[];
  categories: CategoryItem[];
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [mounted, setMounted] = useState(false);

  async function loadDashboardData() {
    try {
      const res = await fetch("/api/admin/dashboard");
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to load admin stats.");
      }
      setData(json.data);
    } catch (err: any) {
      const msg = err?.message || (typeof err === "string" ? err : "Failed to load system statistics.");
      setError(msg);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }

  useEffect(() => {
    setMounted(true);
    loadDashboardData();
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadDashboardData();
  };

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-4">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <p className="text-sm font-semibold text-gray-500">Connecting to database & loading live metrics...</p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="text-center py-16 text-sm text-red-500 bg-red-50 border border-red-200 rounded-2xl p-6 max-w-md mx-auto">
        <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-red-500" />
        <h3 className="font-bold text-gray-900 text-base">Failed to load system statistics</h3>
        <p className="text-xs text-red-700 mt-1">{error}</p>
        <button 
          onClick={loadDashboardData} 
          className="mt-4 px-4 py-2 bg-red-600 text-white rounded-xl text-xs font-semibold hover:bg-red-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  const metrics = data?.metrics;
  const recentOrders = data?.recentOrders || [];
  const recentAuditLogs = data?.recentAuditLogs || [];
  const trends = data?.trends || [];
  const categories = data?.categories || [];

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-12">
      {/* Title & Operations Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight font-display">Platform Operations Dashboard</h2>
          <p className="text-xs text-gray-500 mt-1">Live database monitor, transaction logs, and operations control console.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white border rounded-xl text-xs font-bold text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-indigo-600" : "text-gray-400"}`} />
            <span>{isRefreshing ? "Refreshing..." : "Refresh Live Data"}</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Metrics Grid */}
      {metrics && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {/* GMV */}
          <div className="bg-white p-5 rounded-2xl border shadow-sm space-y-3 relative overflow-hidden group hover:border-emerald-300 transition-all">
            <div className="flex justify-between items-center">
              <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl">
                <DollarSign className="w-4 h-4" />
              </div>
              <span className="text-[9px] font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100 uppercase">
                All-Time
              </span>
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Platform GMV</p>
              <p className="text-xl font-black text-gray-900 mt-0.5 font-mono">₹{metrics.gmv.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</p>
            </div>
          </div>

          {/* Total Orders */}
          <div className="bg-white p-5 rounded-2xl border shadow-sm space-y-3 relative overflow-hidden group hover:border-indigo-300 transition-all">
            <div className="flex justify-between items-center">
              <div className="p-2 bg-indigo-50 text-indigo-700 rounded-xl">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <span className="text-[9px] font-extrabold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100 uppercase">
                {metrics.todayOrders} Today
              </span>
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Orders</p>
              <p className="text-xl font-black text-gray-900 mt-0.5">{metrics.totalOrders} <span className="text-xs font-semibold text-gray-400">placed</span></p>
            </div>
          </div>

          {/* Active Sellers */}
          <div className="bg-white p-5 rounded-2xl border shadow-sm space-y-3 relative overflow-hidden group hover:border-sky-300 transition-all">
            <div className="flex justify-between items-center">
              <div className="p-2 bg-sky-50 text-sky-700 rounded-xl">
                <Users className="w-4 h-4" />
              </div>
              <span className="text-[9px] font-extrabold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full border border-sky-100 uppercase">
                {metrics.totalSellers} Total
              </span>
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Active Sellers</p>
              <p className="text-xl font-black text-gray-900 mt-0.5">{metrics.activeSellers} <span className="text-xs font-semibold text-gray-400">stores</span></p>
            </div>
          </div>

          {/* Outstanding Payouts */}
          <Link href="/admin/payouts" className="bg-white p-5 rounded-2xl border shadow-sm space-y-3 relative overflow-hidden group hover:border-amber-400 transition-all block">
            <div className="flex justify-between items-center">
              <div className="p-2 bg-amber-50 text-amber-700 rounded-xl">
                <Wallet className="w-4 h-4" />
              </div>
              {metrics.outstandingPayouts > 0 && (
                <span className="text-[9px] font-extrabold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 uppercase">
                  Payout Due
                </span>
              )}
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Pending Payouts</p>
              <p className="text-xl font-black text-amber-700 mt-0.5 font-mono">₹{metrics.outstandingPayouts.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</p>
            </div>
          </Link>

          {/* Pending KYC Queue */}
          <Link href="/admin/kyc" className="bg-white p-5 rounded-2xl border shadow-sm space-y-3 relative overflow-hidden group hover:border-purple-300 transition-all block">
            <div className="flex justify-between items-center">
              <div className="p-2 bg-purple-50 text-purple-700 rounded-xl">
                <FileCheck className="w-4 h-4" />
              </div>
              {metrics.pendingKYC > 0 && (
                <span className="text-[9px] font-extrabold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200 uppercase animate-pulse">
                  Review Needed
                </span>
              )}
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">KYC Submissions</p>
              <p className="text-xl font-black text-gray-900 mt-0.5">{metrics.pendingKYC} <span className="text-xs font-semibold text-gray-400">pending</span></p>
            </div>
          </Link>

          {/* Open Disputes */}
          <Link href="/admin/disputes" className="bg-white p-5 rounded-2xl border shadow-sm space-y-3 relative overflow-hidden group hover:border-rose-300 transition-all block">
            <div className="flex justify-between items-center">
              <div className="p-2 bg-rose-50 text-rose-700 rounded-xl">
                <Scale className="w-4 h-4" />
              </div>
              {metrics.openDisputes > 0 && (
                <span className="text-[9px] font-extrabold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200 uppercase animate-pulse">
                  Action Req.
                </span>
              )}
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Open Disputes</p>
              <p className="text-xl font-black text-gray-900 mt-0.5">{metrics.openDisputes} <span className="text-xs font-semibold text-gray-400">open</span></p>
            </div>
          </Link>
        </div>
      )}

      {/* Quick Navigation Shortcuts Bar */}
      <div className="bg-gradient-to-r from-gray-900 via-indigo-950 to-slate-900 rounded-2xl p-5 text-white shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-bold tracking-wide font-display">Operations Control Console</h3>
          </div>
          <p className="text-xs text-gray-300">Quick access to admin workflows, seller payouts, compliance, and user records.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link 
            href="/admin/payouts"
            className="px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/15 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
          >
            <Wallet className="w-3.5 h-3.5 text-amber-400" />
            <span>Payouts ({metrics?.outstandingPayouts ? `₹${metrics.outstandingPayouts.toFixed(0)}` : "Ledger"})</span>
          </Link>
          
          <Link 
            href="/admin/kyc"
            className="px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/15 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
          >
            <FileCheck className="w-3.5 h-3.5 text-purple-400" />
            <span>KYC Queue ({metrics?.pendingKYC || 0})</span>
          </Link>

          <Link 
            href="/admin/disputes"
            className="px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/15 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
          >
            <Scale className="w-3.5 h-3.5 text-rose-400" />
            <span>Disputes ({metrics?.openDisputes || 0})</span>
          </Link>

          <Link 
            href="/admin/users"
            className="px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/15 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
          >
            <Users className="w-3.5 h-3.5 text-sky-400" />
            <span>User Directory</span>
          </Link>
        </div>
      </div>

      {/* Main Grid: Live Orders Feed & Live Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Live Recent Orders Feed */}
        <div className="bg-white rounded-2xl border shadow-sm overflow-hidden lg:col-span-2 space-y-0">
          <div className="p-5 border-b bg-gray-50/50 flex justify-between items-center">
            <div>
              <h3 className="font-bold text-gray-900 text-sm font-display flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-indigo-600" />
                Live Order Transactions Feed
              </h3>
              <p className="text-[11px] text-gray-400 mt-0.5">Real-time order activity across the platform database.</p>
            </div>
            <Link 
              href="/admin/audit"
              className="text-xs text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1"
            >
              <span>View Logs</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b bg-gray-50/70 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  <th className="px-5 py-3">Order Ref</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-12 text-gray-400 font-medium">
                      No order transactions recorded in database yet.
                    </td>
                  </tr>
                ) : (
                  recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50/60 transition-colors">
                      {/* Order Ref */}
                      <td className="px-5 py-3.5 font-mono text-[11px] font-bold text-gray-900">
                        #{order.id.slice(0, 8)}
                      </td>

                      {/* Customer */}
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-gray-900">{order.buyerName}</div>
                        <div className="text-[10px] text-gray-400 font-medium">{order.buyerEmail}</div>
                      </td>

                      {/* Status */}
                      <td className="px-5 py-3.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border ${
                          order.status === "delivered" || order.status === "completed" || order.status === "paid"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : order.status === "cancelled"
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}>
                          {order.status}
                        </span>
                      </td>

                      {/* Amount */}
                      <td className="px-5 py-3.5 text-right font-mono font-bold text-gray-900">
                        ₹{order.totalPrice.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>

                      {/* Date */}
                      <td className="px-5 py-3.5 text-right font-mono text-[10px] text-gray-400" suppressHydrationWarning>
                        {new Date(order.createdAt).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Live Admin Audit & Activity Feed */}
        <div className="bg-white rounded-2xl border shadow-sm overflow-hidden lg:col-span-1 space-y-0 flex flex-col">
          <div className="p-5 border-b bg-gray-50/50">
            <h3 className="font-bold text-gray-900 text-sm font-display flex items-center gap-2">
              <History className="w-4 h-4 text-indigo-600" />
              Recent System Audit Logs
            </h3>
            <p className="text-[11px] text-gray-400 mt-0.5">Recorded administrative actions.</p>
          </div>

          <div className="p-5 flex-grow space-y-4 max-h-[380px] overflow-y-auto">
            {recentAuditLogs.length === 0 ? (
              <div className="text-center py-12 text-gray-400 text-xs font-medium">
                No recent admin activity recorded.
              </div>
            ) : (
              recentAuditLogs.map((log) => (
                <div key={log.id} className="text-xs space-y-1 border-b pb-3 last:border-0 last:pb-0">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded text-[9px] uppercase tracking-wider">
                      {log.actionType.replace("_", " ")}
                    </span>
                    <span className="text-[10px] text-gray-400 font-mono flex items-center gap-1" suppressHydrationWarning>
                      <Clock className="w-3 h-3 text-gray-400" />
                      {new Date(log.createdAt).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}
                    </span>
                  </div>
                  <p className="text-gray-800 font-medium text-[11px] leading-relaxed">{log.details}</p>
                  <p className="text-[10px] text-gray-400">By: {log.adminName}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Analytics Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Line Chart: Revenue Trend */}
        <div className="bg-white rounded-2xl border shadow-sm p-6 space-y-4 lg:col-span-2">
          <div>
            <h3 className="font-bold text-gray-900 text-base font-display">Revenue Trend (30 Days)</h3>
            <p className="text-xs text-gray-400">Daily transaction volume on the platform.</p>
          </div>
          <div className="h-72 w-full pt-2">
            {mounted && trends.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <defs>
                    <linearGradient id="adminGmv" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis tickFormatter={(v) => `₹${v}`} stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip 
                    formatter={(v) => [`₹${Number(v).toLocaleString("en-IN")}`, "Revenue"]}
                    contentStyle={{ backgroundColor: "#ffffff", borderRadius: "12px", border: "1px solid #e2e8f0" }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#4f46e5" strokeWidth={2} fillOpacity={1} fill="url(#adminGmv)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-gray-400">No trend data available</div>
            )}
          </div>
        </div>

        {/* Bar Chart: Category Breakdown */}
        <div className="bg-white rounded-2xl border shadow-sm p-6 space-y-4 lg:col-span-1">
          <div>
            <h3 className="font-bold text-gray-900 text-base font-display">Catalog Breakdown</h3>
            <p className="text-xs text-gray-400">Product inventory across categories.</p>
          </div>
          <div className="h-72 w-full pt-2">
            {mounted && categories.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categories} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <XAxis dataKey="category" stroke="#94a3b8" fontSize={9} tickLine={false} axisLine={false} />
                  <YAxis tickFormatter={(v) => `₹${v}`} stroke="#94a3b8" fontSize={9} tickLine={false} axisLine={false} />
                  <Tooltip 
                    formatter={(v) => [`₹${Number(v).toLocaleString("en-IN")}`, "Catalog Volume"]}
                    contentStyle={{ backgroundColor: "#ffffff", borderRadius: "12px", border: "1px solid #e2e8f0" }}
                  />
                  <Bar dataKey="revenue" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-gray-400">No categories found</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
