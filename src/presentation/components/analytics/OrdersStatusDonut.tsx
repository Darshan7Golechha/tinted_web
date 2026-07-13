"use client";

import React from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { TrendingDown, TrendingUp } from "lucide-react";

interface OrdersStatusDonutProps {
  data: { status: string; count: number }[];
  totalOrders: number;
  cancelledCount: number;
  cancellationRate: number;
  cancellationRateGrowth: number | null;
}

const COLORS: Record<string, string> = {
  paid: "#10b981",       // green
  processing: "#6366f1", // indigo
  shipped: "#3b82f6",    // blue
  delivered: "#22c55e",  // light-green
  completed: "#06b6d4",  // cyan
  cancelled: "#ef4444",  // red
  refunded: "#f59e0b",   // amber
};

const FALLBACK_COLORS = ["#64748b", "#94a3b8", "#cbd5e1"];

export function OrdersStatusDonut({
  data,
  totalOrders,
  cancelledCount,
  cancellationRate,
  cancellationRateGrowth,
}: OrdersStatusDonutProps) {
  const chartData = data
    .filter((d) => d.count > 0)
    .map((d) => ({
      name: d.status.charAt(0).toUpperCase() + d.status.slice(1),
      value: d.count,
      status: d.status,
    }));

  if (chartData.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-gray-400">
        No orders to display status distribution
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
      {/* Donut Chart */}
      <div className="h-56 w-full relative flex items-center justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="45%"
              innerRadius={55}
              outerRadius={75}
              paddingAngle={3}
              dataKey="value"
            >
              {chartData.map((entry, index) => {
                const color = COLORS[entry.status] || FALLBACK_COLORS[index % FALLBACK_COLORS.length];
                return <Cell key={`cell-${index}`} fill={color} />;
              })}
            </Pie>
            <Tooltip 
              contentStyle={{ backgroundColor: "#ffffff", borderRadius: "12px", border: "1px solid #e2e8f0" }}
            />
            <Legend 
              verticalAlign="bottom" 
              height={36} 
              iconType="circle"
              iconSize={8}
              formatter={(value) => <span className="text-[10px] text-gray-600 font-semibold">{value}</span>}
            />
          </PieChart>
        </ResponsiveContainer>

        {/* Centered label */}
        <div className="absolute top-[37%] left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
          <p className="text-xl font-extrabold text-gray-900">{totalOrders}</p>
          <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest mt-0.5">Orders</p>
        </div>
      </div>

      {/* Cancellation Details Panel */}
      <div className="space-y-4 p-4 bg-gray-50/50 rounded-xl border border-gray-100/80 self-center">
        <div>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Cancelled Count</p>
          <p className="text-2xl font-bold text-gray-900 mt-0.5">{cancelledCount} orders</p>
        </div>

        <div>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Cancellation Rate</p>
          <p className="text-2xl font-bold text-gray-900 mt-0.5">{(cancellationRate * 100).toFixed(1)}%</p>
        </div>

        {cancellationRateGrowth !== null && (
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Rate Change (vs last period)</p>
            <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full mt-1.5 ${
              cancellationRateGrowth <= 0
                ? "bg-green-50 text-green-700 border border-green-100"
                : "bg-red-50 text-red-700 border border-red-100"
            }`}>
              {cancellationRateGrowth <= 0 ? (
                <TrendingDown className="h-3 w-3" />
              ) : (
                <TrendingUp className="h-3 w-3" />
              )}
              {cancellationRateGrowth <= 0 ? "Down" : "Up"} {Math.abs(cancellationRateGrowth).toFixed(1)}%
              <span className="text-[10px] text-gray-400 font-normal"> (pp difference)</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
