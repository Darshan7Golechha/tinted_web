"use client";

import { useEffect, useState } from "react";
import { Star, MessageSquare, Loader2, ArrowRight } from "lucide-react";

interface Review {
  id: string;
  rating: number;
  comment: string;
  images: string[];
  createdAt: string;
  buyerName?: string;
  buyerAvatarUrl?: string | null;
  sellerReply: string | null;
  sellerRepliedAt: string | null;
}

interface Stats {
  avgRating: number;
  reviewCount: number;
  ratingDistribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

interface StorefrontReviewsProps {
  sellerId: string;
}

export default function StorefrontReviews({ sellerId }: StorefrontReviewsProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadReviews() {
      try {
        const res = await fetch(`/api/sellers/${sellerId}/reviews?limit=30`);
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error?.message || "Failed to load reviews.");
        }
        setReviews(json.data || []);
        setStats(json.stats || null);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadReviews();
  }, [sellerId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 space-y-4">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <p className="text-sm text-gray-500">Loading reviews...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12 text-sm text-red-500 bg-red-50/50 border border-red-150 rounded-2xl p-4">
        Error loading reviews: {error}
      </div>
    );
  }

  const totalReviews = stats?.reviewCount || 0;
  const avgRating = stats?.avgRating || 0;
  const distribution = stats?.ratingDistribution || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  return (
    <div className="space-y-8 animate-fade-in">
      {totalReviews > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          {/* Summary section */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-6 md:col-span-1 shadow-sm">
            <div className="text-center space-y-2">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Average Store Rating</h4>
              <p className="text-5xl font-extrabold text-gray-900">{avgRating.toFixed(2)}</p>
              <div className="flex items-center justify-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-5 h-5 ${
                      star <= Math.round(avgRating) ? "fill-amber-400 text-amber-400" : "text-gray-200"
                    }`}
                  />
                ))}
              </div>
              <p className="text-xs text-gray-500 font-semibold">{totalReviews} reviews</p>
            </div>

            {/* Distribution bars */}
            <div className="space-y-3 pt-4 border-t">
              {([5, 4, 3, 2, 1] as const).map((ratingVal) => {
                const count = distribution[ratingVal] || 0;
                const percent = totalReviews > 0 ? (count / totalReviews) * 100 : 0;
                return (
                  <div key={ratingVal} className="flex items-center gap-3 text-xs font-medium text-gray-600">
                    <span className="w-3 text-right">{ratingVal}</span>
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 flex-shrink-0" />
                    <div className="flex-grow h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-400 transition-all rounded-full" style={{ width: `${percent}%` }} />
                    </div>
                    <span className="w-8 text-right text-gray-400">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Reviews list */}
          <div className="md:col-span-2 space-y-6">
            <h3 className="text-lg font-bold text-gray-900 font-display">Customer Comments</h3>
            <div className="space-y-4">
              {reviews.map((r) => (
                <div key={r.id} className="bg-white border border-gray-150 rounded-2xl p-5 space-y-4 shadow-sm hover:shadow transition-shadow">
                  {/* Review header */}
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex gap-3 items-center">
                      {r.buyerAvatarUrl ? (
                        <img src={r.buyerAvatarUrl} alt={r.buyerName} className="w-9 h-9 rounded-full object-cover border" />
                      ) : (
                        <div className="w-9 h-9 bg-indigo-50 border rounded-full flex items-center justify-center text-indigo-500 font-bold text-sm">
                          {r.buyerName?.charAt(0).toUpperCase() || "A"}
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-bold text-gray-900">{r.buyerName || "Anonymous Buyer"}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <div className="flex gap-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`w-3.5 h-3.5 ${
                                  star <= r.rating ? "fill-amber-400 text-amber-400" : "text-gray-250 text-gray-200"
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-[10px] text-gray-400 font-mono" suppressHydrationWarning>
                            {new Date(r.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Comment */}
                  <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{r.comment}</p>

                  {/* Review Images */}
                  {r.images && r.images.length > 0 && (
                    <div className="flex gap-2.5 flex-wrap pt-1">
                      {r.images.map((img, idx) => (
                        <a key={idx} href={img} target="_blank" rel="noopener noreferrer" className="relative w-16 h-16 rounded-xl border overflow-hidden hover:opacity-90 transition-opacity">
                          <img src={img} alt="Attached review image" className="w-full h-full object-cover" />
                        </a>
                      ))}
                    </div>
                  )}

                  {/* Seller reply */}
                  {r.sellerReply && (
                    <div className="bg-indigo-50/40 border border-indigo-100/40 rounded-xl p-4 space-y-2 mt-3 ml-4">
                      <div className="flex items-center justify-between text-[11px] font-bold text-indigo-900 uppercase tracking-widest">
                        <span>Response from Artisan</span>
                      </div>
                      <p className="text-sm text-indigo-950/80 leading-relaxed font-medium">{r.sellerReply}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-20 bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-col items-center justify-center space-y-3">
          <MessageSquare className="w-10 h-10 text-gray-300" />
          <h4 className="text-base font-bold text-gray-700">No reviews yet</h4>
          <p className="text-xs text-gray-400 max-w-xs">This store has not received any shop reviews from customers yet.</p>
        </div>
      )}
    </div>
  );
}
