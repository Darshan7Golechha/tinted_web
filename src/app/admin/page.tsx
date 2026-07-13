"use client";

import { useEffect, useState } from "react";
import { 
  TrendingUp, 
  ShoppingBag, 
  Users, 
  DollarSign, 
  AlertTriangle, 
  FileCheck, 
  Loader2,
  RefreshCw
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
  todayOrders: number;
  activeSellers: number;
  gmv: number;
  openDisputes: number;
  pendingKYC: number;
  pendingCorporate: number;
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
  trends: TrendItem[];
  categories: CategoryItem[];
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  async function loadDashboardData() {
    try {
      const res = await fetch("/api/admin/dashboard");
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to load admin stats.");
      }
      setData(json.data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }

  useEffect(() => {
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
        <p className="text-sm text-gray-500">Loading operations console...</p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="text-center py-16 text-sm text-red-500 bg-red-50 border border-red-200 rounded-2xl p-6 max-w-md mx-auto">
        <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-red-500" />
        <h3 className="font-bold text-gray-900 text-base">Failed to load statistics</h3>
        <p className="text-xs text-red-700 mt-1">{error}</p>
        <button onClick={loadDashboardData} className="mt-4 px-4 py-2 bg-red-650 bg-red-600 text-white rounded-xl text-xs font-semibold hover:bg-red-700">
          Try Again
        </button>
      </div>
    );
  }

  const metrics = data?.metrics;
  const trends = data?.trends || [];
  const categories = data?.categories || [];

  return (
    <div className="space-y-8">
      {/* Title */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight font-display">System Overview</h2>
          <p className="text-sm text-gray-500">Real-time metrics, active queues, and platform analytics.</p>
        </div>
        <button 
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-white border rounded-xl text-xs font-bold text-gray-700 shadow-sm hover:bg-gray-55 shadow-gray-100 hover:bg-gray-50 disabled:opacity-50 transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-indigo-600" : "text-gray-400"}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Metrics Grid */}
      {metrics && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* GMV */}
          <div className="bg-white p-6 rounded-2xl border shadow-sm space-y-4 hover:shadow transition-shadow">
            <div className="flex justify-between items-center">
              <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl">
                <DollarSign className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">All-Time</span>
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Platform GMV</p>
              <p className="text-2xl font-extrabold text-gray-900 mt-1">₹{metrics.gmv.toLocaleString()}</p>
            </div>
          </div>

          {/* Today's Orders */}
          <div className="bg-white p-6 rounded-2xl border shadow-sm space-y-4 hover:shadow transition-shadow">
            <div className="flex justify-between items-center">
              <div className="p-2.5 bg-indigo-50 text-indigo-700 rounded-xl">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold text-indigo-650 bg-indigo-50 px-2 py-0.5 rounded-full">Today</span>
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Today&apos;s Orders</p>
              <p className="text-2xl font-extrabold text-gray-900 mt-1">{metrics.todayOrders} orders</p>
            </div>
          </div>

          {/* Active Sellers */}
          <div className="bg-white p-6 rounded-2xl border shadow-sm space-y-4 hover:shadow transition-shadow">
            <div className="flex justify-between items-center">
              <div className="p-2.5 bg-sky-50 text-sky-700 rounded-xl">
                <Users className="w-5 h-5" />
              </div>
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Active Sellers</p>
              <p className="text-2xl font-extrabold text-gray-900 mt-1">{metrics.activeSellers} stores</p>
            </div>
          </div>

          {/* Pending KYC Queue */}
          <div className="bg-white p-6 rounded-2xl border shadow-sm space-y-4 hover:shadow transition-shadow">
            <div className="flex justify-between items-center">
              <div className="p-2.5 bg-amber-50 text-amber-700 rounded-xl">
                <FileCheck className="w-5 h-5" />
              </div>
              {metrics.pendingKYC > 0 && (
                <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full animate-pulse">Action Required</span>
              )}
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Pending KYC Queue</p>
              <p className="text-2xl font-extrabold text-gray-900 mt-1">{metrics.pendingKYC} submissions</p>
            </div>
          </div>

          {/* Pending Corporate Verifications */}
          <div className="bg-white p-6 rounded-2xl border shadow-sm space-y-4 hover:shadow transition-shadow">
            <div className="flex justify-between items-center">
              <div className="p-2.5 bg-pink-50 text-pink-700 rounded-xl">
                <FileCheck className="w-5 h-5" />
              </div>
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Corporate Requests</p>
              <p className="text-2xl font-extrabold text-gray-900 mt-1">{metrics.pendingCorporate} pending</p>
            </div>
          </div>

          {/* Open Disputes */}
          <div className="bg-white p-6 rounded-2xl border shadow-sm space-y-4 hover:shadow transition-shadow">
            <div className="flex justify-between items-center">
              <div className="p-2.5 bg-rose-50 text-rose-700 rounded-xl">
                <AlertTriangle className="w-5 h-5" />
              </div>
              {metrics.openDisputes > 0 && (
                <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full animate-pulse">Urgent</span>
              )}
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Open Disputes</p>
              <p className="text-2xl font-extrabold text-gray-900 mt-1">{metrics.openDisputes} disputed</p>
            </div>
          </div>
        </div>
      )}

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Line Chart */}
        <div className="bg-white rounded-2xl border shadow-sm p-6 space-y-4 lg:col-span-2">
          <div>
            <h3 className="font-bold text-gray-900 text-base">Revenue Trend (30 Days)</h3>
            <p className="text-xs text-gray-400">Total delivered daily volume on the platform.</p>
          </div>
          <div className="h-72 w-full pt-4">
            {trends.length > 0 ? (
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
                    formatter={(v) => [`₹${Number(v).toLocaleString()}`, "GMV"]}
                    contentStyle={{ backgroundColor: "#ffffff", borderRadius: "12px", border: "1px solid #e2e8f0" }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#4f46e5" strokeWidth={2} fillOpacity={1} fill="url(#adminGmv)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-gray-400">No GMV trends data available</div>
            )}
          </div>
        </div>

        {/* Bar Chart */}
        <div className="bg-white rounded-2xl border shadow-sm p-6 space-y-4 lg:col-span-1">
          <div>
            <h3 className="font-bold text-gray-900 text-base">Category Performance</h3>
            <p className="text-xs text-gray-400">Sales volume share per category.</p>
          </div>
          <div className="h-72 w-full pt-4">
            {categories.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categories} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <XAxis dataKey="category" stroke="#94a3b8" fontSize={9} tickLine={false} axisLine={false} />
                  <YAxis tickFormatter={(v) => `₹${v}`} stroke="#94a3b8" fontSize={9} tickLine={false} axisLine={false} />
                  <Tooltip 
                    formatter={(v) => [`₹${Number(v).toLocaleString()}`, "Revenue"]}
                    contentStyle={{ backgroundColor: "#ffffff", borderRadius: "12px", border: "1px solid #e2e8f0" }}
                  />
                  <Bar dataKey="revenue" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-gray-400">No category sales recorded</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
