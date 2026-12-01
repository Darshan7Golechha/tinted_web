"use client";

import React from "react";
import { Star, MessageSquare, User } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer } from "recharts";

interface RecentReview {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  buyerName: string;
}

interface ReviewsAnalyticsSectionProps {
  avgRating: number;
  totalReviews: number;
  starDistribution: Record<number, number>;
  recentReviews: RecentReview[];
}

export function ReviewsAnalyticsSection({
  avgRating,
  totalReviews,
  starDistribution,
  recentReviews,
}: ReviewsAnalyticsSectionProps) {
  const starData = [
    { name: "5 ★", count: starDistribution[5] || 0 },
    { name: "4 ★", count: starDistribution[4] || 0 },
    { name: "3 ★", count: starDistribution[3] || 0 },
    { name: "2 ★", count: starDistribution[2] || 0 },
    { name: "1 ★", count: starDistribution[1] || 0 },
  ];

  return (
    <div className="bg-white rounded-[24px] border border-stone-200/60 p-6 shadow-2xs space-y-6">
      <div className="border-b border-stone-100 pb-3">
        <h3 className="font-serif font-bold text-stone-900 text-lg">Customer Reviews & Feedback</h3>
        <p className="text-xs text-stone-400 mt-0.5">Average store rating, sentiment distribution, and buyer comments.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Metric Summary */}
        <div className="flex flex-col items-center justify-center text-center p-5 bg-[#FDF0D5]/40 rounded-2xl border border-amber-200/40 shrink-0">
          <p className="text-xs font-bold text-amber-950 uppercase tracking-widest">Average Store Rating</p>
          <p className="text-5xl font-black font-display text-stone-900 mt-2">{avgRating.toFixed(2)}</p>
          <div className="flex gap-1 mt-2 text-amber-400">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={`h-5 w-5 ${
                  i < Math.round(avgRating) ? "fill-amber-400 text-amber-400" : "text-stone-200"
                }`}
              />
            ))}
          </div>
          <p className="text-xs text-stone-500 mt-2 font-medium">{totalReviews} total customer reviews</p>
        </div>

        {/* Star Distribution Chart */}
        <div className="flex flex-col justify-center h-48 bg-stone-50/50 p-4 rounded-2xl border border-stone-100">
          <p className="text-xs font-bold text-stone-400 uppercase tracking-widest mb-3 px-1">Rating Distribution</p>
          {totalReviews > 0 ? (
            <div className="h-36 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  layout="vertical"
                  data={starData}
                  margin={{ top: 0, right: 20, left: 0, bottom: 0 }}
                >
                  <XAxis type="number" hide />
                  <YAxis
                    dataKey="name"
                    type="category"
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    width={35}
                  />
                  <Bar dataKey="count" fill="#E07A5F" radius={[0, 4, 4, 0]} barSize={10} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-xs text-stone-400 text-center py-6">No rating distribution data available.</p>
          )}
        </div>

        {/* Recent Reviews Snippets */}
        <div className="space-y-3">
          <p className="text-xs font-bold text-stone-400 uppercase tracking-widest px-1">Recent Buyer Feedback</p>
          {recentReviews.length > 0 ? (
            <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
              {recentReviews.map((rev) => (
                <div key={rev.id} className="p-3 bg-stone-50/80 rounded-2xl border border-stone-100 space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-stone-800 flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                      {rev.buyerName}
                    </span>
                    <span className="text-stone-400 text-[10px]">{rev.createdAt}</span>
                  </div>
                  <div className="flex gap-0.5 text-amber-400">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3 w-3 ${
                          i < rev.rating ? "fill-amber-400 text-amber-400" : "text-stone-200"
                        }`}
                      />
                    ))}
                  </div>
                  {rev.comment ? (
                    <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed italic">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                  ) : (
                    <p className="text-xs text-stone-400 italic">No comment left.</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-6 text-center text-stone-400 space-y-2">
              <MessageSquare className="h-6 w-6 text-stone-300" />
              <p className="text-xs">No reviews submitted yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
