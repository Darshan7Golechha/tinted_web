"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { Star, ChevronDown, Loader2, Send, User, X } from "lucide-react";
import { ReviewModal } from "@/presentation/components/reviews/ReviewModal";

interface Review {
  id: string;
  productId: string;
  buyerId: string;
  orderId: string;
  rating: number;
  comment: string;
  images: string[];
  moderationStatus: string;
  sentiment: string | null;
  isRemoved: boolean;
  createdAt: string;
  updatedAt: string;
  buyerName?: string;
  buyerAvatarUrl?: string | null;
  sellerReply?: string | null;
  sellerRepliedAt?: string | null;
  sellerReplyUpdatedAt?: string | null;
}

interface ReviewStats {
  avgRating: number;
  reviewCount: number;
  ratingDistribution: Record<string, number>;
}

interface Props {
  productId: string;
  isAuthenticated: boolean;
  isSeller?: boolean;
  eligibleOrderId?: string | null;
  productTitle?: string;
  storeName?: string;
}

// ─── Rating Distribution Bar ─────────────────────────────────
function RatingBar({
  stars,
  count,
  total,
}: {
  stars: number;
  count: number;
  total: number;
}) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-4 text-right text-gray-500 font-medium">{stars}</span>
      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-amber-400 rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-8 text-right text-gray-400 text-xs">{count}</span>
    </div>
  );
}

// ─── Single Review Card ──────────────────────────────────────
function ReviewCard({
  review,
  isSeller,
  storeName,
  onReplySubmit,
}: {
  review: Review;
  isSeller: boolean;
  storeName?: string;
  onReplySubmit: () => void;
}) {
  const date = new Date(review.createdAt);
  const timeAgo = getTimeAgo(date);

  const [showReplyForm, setShowReplyForm] = useState(false);
  const [replyText, setReplyText] = useState(review.sellerReply || "");
  const [submittingReply, setSubmittingReply] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [selectedImg, setSelectedImg] = useState<string | null>(null);

  const isWithinEditWindow = (() => {
    if (!review.sellerRepliedAt) return true;
    const repliedDate = new Date(review.sellerRepliedAt);
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    return repliedDate >= sevenDaysAgo;
  })();

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;

    setSubmittingReply(true);
    setReplyError(null);

    try {
      const res = await fetch(`/api/reviews/${review.id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reply: replyText.trim() }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to submit reply");
      }

      setShowReplyForm(false);
      onReplySubmit();
    } catch (err: any) {
      setReplyError(err.message || "Something went wrong.");
    } finally {
      setSubmittingReply(false);
    }
  };

  return (
    <div className="py-5 border-b border-gray-100 last:border-b-0 animate-fade-in">
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div className="w-9 h-9 rounded-full bg-indigo-50 flex items-center justify-center overflow-hidden shrink-0">
          {review.buyerAvatarUrl ? (
            <Image
              src={review.buyerAvatarUrl}
              alt={review.buyerName || "Reviewer"}
              width={36}
              height={36}
              className="object-cover"
            />
          ) : (
            <User className="w-4 h-4 text-indigo-400" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          {/* Name + Stars + Date */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-gray-900">
              {review.buyerName || "Anonymous"}
            </span>
            <div className="flex gap-0.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`w-3.5 h-3.5 ${
                    s <= review.rating
                      ? "fill-amber-400 text-amber-400"
                      : "fill-gray-200 text-gray-200"
                  }`}
                />
              ))}
            </div>
            <span className="text-xs text-gray-400">{timeAgo}</span>
          </div>

          {/* Comment */}
          <p className="text-sm text-gray-600 mt-1.5 leading-relaxed">
            {review.comment}
          </p>

          {/* Images */}
          {review.images && review.images.length > 0 && (
            <div className="flex gap-2 mt-3">
              {review.images.slice(0, 3).map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImg(img)}
                  className="relative w-16 h-16 rounded-lg overflow-hidden bg-gray-100 hover:opacity-90 active:scale-95 transition-all"
                >
                  <Image
                    src={img}
                    alt={`Review image ${idx + 1}`}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Lightbox for review image */}
          {selectedImg && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 animate-in fade-in duration-200">
              <div className="relative max-w-3xl max-h-[90vh] z-10">
                <button
                  onClick={() => setSelectedImg(null)}
                  className="absolute -top-12 right-0 bg-white/20 hover:bg-white/30 text-white rounded-full p-2"
                >
                  <X className="w-5 h-5" />
                </button>
                <img src={selectedImg} alt="Review image enlarged" className="max-w-full max-h-[80vh] rounded-xl object-contain shadow-2xl" />
              </div>
              <div className="fixed inset-0" onClick={() => setSelectedImg(null)} />
            </div>
          )}

          {/* Seller Reply Card */}
          {review.sellerReply && (
            <div className="mt-4 ml-1 pl-4 border-l-2 border-indigo-100 bg-gray-50/50 rounded-r-2xl py-3 px-4 space-y-1">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center overflow-hidden text-[9px] font-bold text-indigo-600">
                  {storeName ? storeName.charAt(0).toUpperCase() : "S"}
                </div>
                <span className="text-xs font-semibold text-gray-800">
                  Response from {storeName || "Store"}
                </span>
                <span className="text-[10px] text-gray-400">
                  {review.sellerRepliedAt && getTimeAgo(new Date(review.sellerRepliedAt))}
                </span>
              </div>
              <p className="text-xs text-gray-600 leading-relaxed pl-7">
                {review.sellerReply}
              </p>
            </div>
          )}

          {/* Seller Reply Actions */}
          {isSeller && (
            <div className="mt-2.5">
              {!showReplyForm ? (
                (!review.sellerReply || isWithinEditWindow) && (
                  <button
                    onClick={() => {
                      setReplyText(review.sellerReply || "");
                      setShowReplyForm(true);
                    }}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline inline-flex items-center gap-1 transition-colors"
                  >
                    {review.sellerReply ? "Edit Reply" : "Reply"}
                  </button>
                )
              ) : (
                <form onSubmit={handleReplySubmit} className="mt-3 bg-white border border-gray-100 rounded-2xl p-4 shadow-sm space-y-3 animate-fade-in max-w-lg">
                  <div className="flex justify-between items-baseline">
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                      {review.sellerReply ? "Edit Response" : "Write Response"}
                    </span>
                    <span className="text-[9px] text-gray-400 font-medium">
                      {replyText.length} / 1000
                    </span>
                  </div>
                  <textarea
                    required
                    maxLength={1000}
                    rows={3}
                    placeholder="Write a response to this customer's review..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl p-3 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 resize-none transition-all placeholder-gray-400"
                  />
                  {replyError && (
                    <p className="text-[10px] text-red-600 bg-red-50 rounded-lg px-2.5 py-1">{replyError}</p>
                  )}
                  <div className="flex gap-2 justify-end">
                    <button
                      type="button"
                      disabled={submittingReply}
                      onClick={() => {
                        setShowReplyForm(false);
                        setReplyError(null);
                      }}
                      className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-500 hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingReply || !replyText.trim()}
                      className="px-4 py-1.5 rounded-xl bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-700 disabled:bg-gray-300 transition-colors flex items-center gap-1.5 shadow-sm"
                    >
                      {submittingReply ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Submitting...
                        </>
                      ) : (
                        "Submit"
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────
export default function ProductReviewsSection({
  productId,
  isAuthenticated,
  isSeller = false,
  eligibleOrderId = null,
  productTitle = "",
  storeName = "",
}: Props) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [ratingFilter, setRatingFilter] = useState<number | null>(null);

  // Modal control state
  const [showReviewModal, setShowReviewModal] = useState(false);

  const fetchReviews = useCallback(
    async (cursor?: string) => {
      const isInitial = !cursor;
      isInitial ? setLoading(true) : setLoadingMore(true);

      try {
        const params = new URLSearchParams();
        if (cursor) params.set("cursor", cursor);
        if (ratingFilter) params.set("rating", String(ratingFilter));
        params.set("limit", "10");

        const res = await fetch(
          `/api/products/${productId}/reviews?${params}`
        );
        const json = await res.json();

        if (!res.ok) throw new Error(json.error?.message || "Failed to load reviews");

        const newReviews = json.data || [];
        setReviews((prev) => (isInitial ? newReviews : [...prev, ...newReviews]));
        setStats(json.stats || null);
        setNextCursor(json.meta?.next_cursor || null);
        setHasMore(json.meta?.has_more || false);
      } catch {
        // silently handle — empty state will show
      } finally {
        isInitial ? setLoading(false) : setLoadingMore(false);
      }
    },
    [productId, ratingFilter]
  );

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleFilterChange = (rating: number | null) => {
    setRatingFilter(rating);
    setNextCursor(null);
    setReviews([]);
  };

  return (
    <section className="mt-12 pb-16" id="reviews">
      <div className="border-t border-gray-100 pt-10">
        <h2 className="text-xl font-bold text-gray-900 mb-6">
          Customer Reviews
        </h2>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* ── Left: Stats Summary ────────────────────────────── */}
            <div className="lg:col-span-1">
              <div className="bg-gray-50 rounded-2xl p-6 sticky top-24">
                {stats && stats.reviewCount > 0 ? (
                  <>
                    {/* Big average */}
                    <div className="text-center mb-4">
                      <span className="text-5xl font-bold text-gray-900">
                        {stats.avgRating.toFixed(1)}
                      </span>
                      <div className="flex justify-center gap-0.5 mt-2">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-5 h-5 ${
                              s <= Math.round(stats.avgRating)
                                ? "fill-amber-400 text-amber-400"
                                : "fill-gray-200 text-gray-200"
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-sm text-gray-500 mt-1">
                        Based on {stats.reviewCount}{" "}
                        {stats.reviewCount === 1 ? "review" : "reviews"}
                      </p>
                    </div>

                    {/* Distribution bars */}
                    <div className="space-y-1.5">
                      {[5, 4, 3, 2, 1].map((star) => (
                        <button
                          key={star}
                          onClick={() =>
                            handleFilterChange(
                              ratingFilter === star ? null : star
                            )
                          }
                          className={`w-full rounded-lg px-2 py-1 transition-colors ${
                            ratingFilter === star
                              ? "bg-indigo-55 ring-1 ring-indigo-200"
                              : "hover:bg-gray-100"
                          }`}
                        >
                          <RatingBar
                            stars={star}
                            count={
                              stats.ratingDistribution[String(star)] || 0
                            }
                            total={stats.reviewCount}
                          />
                        </button>
                      ))}
                    </div>

                    {ratingFilter && (
                      <button
                        onClick={() => handleFilterChange(null)}
                        className="mt-3 text-xs text-indigo-600 hover:underline font-medium w-full text-center"
                      >
                        Clear filter
                      </button>
                    )}
                  </>
                ) : (
                  <div className="text-center py-4">
                    <Star className="w-10 h-10 mx-auto text-gray-200 mb-2" />
                    <p className="text-sm text-gray-500">No reviews yet</p>
                    <p className="text-xs text-gray-400 mt-1">
                      Be the first to review this product
                    </p>
                  </div>
                )}

                {/* Write review button (only if eligible order exists) */}
                {eligibleOrderId && (
                  <button
                    onClick={() => setShowReviewModal(true)}
                    className="mt-4 w-full bg-indigo-600 hover:bg-indigo-700 text-white text-sm
                               font-semibold py-2.5 rounded-xl transition-all hover:shadow-md
                               active:scale-[0.98]"
                  >
                    Leave a Review
                  </button>
                )}
              </div>
            </div>

            {/* ── Right: Reviews List ────────────────────────────── */}
            <div className="lg:col-span-2">
              {/* Reviews list */}
              {reviews.length > 0 ? (
                <>
                  <div className="divide-y divide-gray-100">
                    {reviews.map((review) => (
                      <ReviewCard
                        key={review.id}
                        review={review}
                        isSeller={isSeller}
                        storeName={storeName}
                        onReplySubmit={fetchReviews}
                      />
                    ))}
                  </div>

                  {hasMore && (
                    <button
                      onClick={() => nextCursor && fetchReviews(nextCursor)}
                      disabled={loadingMore}
                      className="mt-4 w-full py-3 text-sm font-medium text-indigo-600
                                 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100
                                 rounded-xl transition-all inline-flex items-center
                                 justify-center gap-2 disabled:opacity-50"
                    >
                      {loadingMore ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                      {loadingMore ? "Loading..." : "Load more reviews"}
                    </button>
                  )}
                </>
              ) : (
                <div className="text-center py-12">
                  <p className="text-sm text-gray-400">
                    {ratingFilter
                      ? `No ${ratingFilter}-star reviews found`
                      : "No reviews yet for this product"}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Shared Review Modal Dialog */}
      {showReviewModal && eligibleOrderId && (
        <ReviewModal
          productId={productId}
          orderId={eligibleOrderId}
          productTitle={productTitle}
          onSuccess={fetchReviews}
          onClose={() => setShowReviewModal(false)}
        />
      )}
    </section>
  );
}

// ─── Utility ─────────────────────────────────────────────────
function getTimeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}
