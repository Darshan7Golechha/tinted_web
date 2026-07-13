"use client";

import { useEffect, useState } from "react";
import { 
  ShieldAlert, 
  Check, 
  Trash2, 
  Loader2, 
  AlertTriangle, 
  Star 
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";

interface FlaggedReview {
  id: string;
  type: "product" | "vendor";
  rating: number;
  comment: string;
  created_at: string;
  buyer_name: string;
  moderation_status: string;
  target_name: string;
  seller_name: string;
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<FlaggedReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionReviewId, setActionReviewId] = useState<string | null>(null);

  async function loadFlaggedReviews() {
    try {
      const res = await fetch("/api/admin/reviews/moderation");
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to load flagged reviews.");
      }
      setReviews(json.data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFlaggedReviews();
  }, []);

  const handleApprove = async (review: FlaggedReview) => {
    setActionReviewId(review.id);
    try {
      const res = await fetch(`/api/admin/reviews/moderation/${review.id}/approve?type=${review.type}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to approve review.");
      }
      // Remove from list
      setReviews((prev) => prev.filter((r) => r.id !== review.id));
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionReviewId(null);
    }
  };

  const handleRemove = async (review: FlaggedReview) => {
    if (!confirm("Are you sure you want to permanently remove this review? it will be deleted from public listing.")) {
      return;
    }
    setActionReviewId(review.id);
    try {
      const res = await fetch(`/api/admin/reviews/moderation/${review.id}/remove?type=${review.type}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to remove review.");
      }
      // Remove from list
      setReviews((prev) => prev.filter((r) => r.id !== review.id));
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionReviewId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 tracking-tight font-display">Review Moderation</h2>
        <p className="text-sm text-gray-500">Moderate customer reviews flagged by AI or sellers for policy violations.</p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Moderation Queue */}
      <div className="space-y-4">
        {loading ? (
          <div className="bg-white border rounded-2xl p-20 flex flex-col items-center justify-center space-y-3 shadow-sm">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-650 text-indigo-600" />
            <p className="text-xs text-gray-400">Loading flagged reviews...</p>
          </div>
        ) : reviews.length > 0 ? (
          reviews.map((r) => (
            <div 
              key={r.id} 
              className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6 hover:shadow transition-all duration-200"
            >
              <div className="space-y-3 flex-grow min-w-0">
                {/* Meta details */}
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-gray-500">
                  <span className="font-bold text-gray-900">{r.buyer_name}</span>
                  <span>reviewed</span>
                  <span className="font-bold text-gray-800 underline">{r.target_name}</span>
                  <span className="text-gray-300">·</span>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-655 text-indigo-600 bg-indigo-50 border border-indigo-100/20 px-2 py-0.5 rounded-full">
                    {r.type === "product" ? "Product Review" : "Store Review"}
                  </span>
                  <span className="text-gray-300">·</span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 border border-amber-100/40 px-2 py-0.5 rounded-md">
                    {r.moderation_status.replace("_", " ")}
                  </span>
                </div>

                {/* Rating & Comment */}
                <div className="space-y-2 bg-red-50/20 border border-red-50/50 p-4 rounded-xl">
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-3.5 h-3.5 ${
                          star <= r.rating ? "fill-amber-400 text-amber-400" : "text-gray-200"
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-gray-700 whitespace-pre-wrap leading-relaxed font-semibold italic">
                    &quot;{r.comment}&quot;
                  </p>
                </div>

                <div suppressHydrationWarning className="text-[10px] text-gray-400 font-medium">
                  Artisan Store: {r.seller_name} · Date: {new Date(r.created_at).toLocaleString()}
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2 self-end md:self-auto shrink-0">
                <Button
                  onClick={() => handleRemove(r)}
                  disabled={actionReviewId === r.id}
                  variant="outline"
                  size="sm"
                  className="rounded-xl border-red-200 text-red-650 text-red-600 hover:bg-red-50 font-bold text-xs h-9 flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </Button>
                <Button
                  onClick={() => handleApprove(r)}
                  disabled={actionReviewId === r.id}
                  size="sm"
                  className="bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold text-xs h-9 flex items-center gap-1"
                >
                  {actionReviewId === r.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" /> Approve
                    </>
                  )}
                </Button>
              </div>
            </div>
          ))
        ) : (
          <div className="bg-white border rounded-2xl py-24 text-center text-gray-400 space-y-2 shadow-sm">
            <ShieldAlert className="w-8 h-8 mx-auto text-gray-300 animate-pulse" />
            <h4 className="font-bold text-gray-700">Moderation Queue Clean!</h4>
            <p className="text-xs text-gray-400">There are no flagged or held reviews to moderate.</p>
          </div>
        )}
      </div>
    </div>
  );
}
