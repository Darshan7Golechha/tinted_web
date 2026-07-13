"use client";

import { useState, useRef } from "react";
import { Star, UploadCloud, Loader2, X, AlertTriangle, Check } from "lucide-react";
import { Button } from "@/presentation/components/ui/button";

interface ReviewModalProps {
  productId: string;
  orderId: string;
  productTitle: string;
  onSuccess: () => void;
  onClose: () => void;
}

function ImageSlot({
  url,
  index,
  onUpload,
  onRemove,
  uploading,
}: {
  url: string | null;
  index: number;
  onUpload: (file: File) => Promise<void>;
  onRemove: () => void;
  uploading: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);

  return (
    <div className="relative group">
      <button
        type="button"
        onClick={() => !url && !uploading && ref.current?.click()}
        disabled={!!url || uploading}
        className={`
          relative w-full aspect-square rounded-xl border-2 overflow-hidden
          flex flex-col items-center justify-center bg-gray-50 transition-all duration-200
          ${url ? "border-gray-200 cursor-default" : "border-dashed border-gray-300 hover:border-indigo-400 hover:bg-indigo-50/20 cursor-pointer"}
        `}
      >
        {url ? (
          <img src={url} alt={`Review image ${index + 1}`} className="w-full h-full object-cover" />
        ) : uploading ? (
          <Loader2 className="w-5 h-5 text-indigo-500 animate-spin" />
        ) : (
          <div className="text-center p-1">
            <UploadCloud className="w-5 h-5 text-gray-400 mx-auto mb-1" />
            <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Add Photo</span>
          </div>
        )}
      </button>

      {/* Remove button on hover */}
      {url && !uploading && (
        <div className="absolute -top-1.5 -right-1.5 opacity-0 group-hover:opacity-100 transition-opacity z-10">
          <button
            type="button"
            onClick={onRemove}
            className="bg-white/95 rounded-full p-1 shadow border border-gray-100 hover:bg-red-50 hover:text-red-500 transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      <input
        ref={ref}
        type="file"
        accept="image/jpeg,image/png"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (file) await onUpload(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}

export function ReviewModal({
  productId,
  orderId,
  productTitle,
  onSuccess,
  onClose,
}: ReviewModalProps) {
  // Star rating states
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);

  // Comment states
  const [comment, setComment] = useState<string>("");

  // Image states (up to 3 slots)
  const [uploadedUrls, setUploadedUrls] = useState<string[]>([]);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);

  // Form states
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);

  // Image upload handler
  async function handleImageUpload(file: File, index: number) {
    if (file.size > 5 * 1024 * 1024) {
      setError("Photos must be under 5MB.");
      return;
    }
    setError(null);
    setUploadingIndex(index);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload/review-image", {
        method: "POST",
        body: formData,
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Upload failed.");
      }

      setUploadedUrls((prev) => [...prev, json.url]);
    } catch (err: any) {
      setError(err.message || "Failed to upload photo.");
    } finally {
      setUploadingIndex(null);
    }
  }

  // Image remove handler
  function handleRemoveImage(index: number) {
    setUploadedUrls((prev) => prev.filter((_, i) => i !== index));
    setError(null);
  }

  // Form submission handler
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (rating === 0) {
      setError("Please select a rating.");
      return;
    }
    if (!comment.trim()) {
      setError("Please write a comment.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/products/${productId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: orderId,
          rating,
          comment,
          images: uploadedUrls,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to submit review.");
      }

      setSuccess(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 2000);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal content */}
      <div className="bg-white border border-gray-100 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl z-10 animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 pt-6 pb-4 flex justify-between items-start border-b border-gray-50 bg-gray-50/50">
          <div>
            <h3 className="text-lg font-bold text-gray-900 font-display">Write a Review</h3>
            <p className="text-xs text-gray-500 mt-1 line-clamp-1">{productTitle}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1 hover:bg-gray-100 rounded-full"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3.5 bg-red-50 border border-red-100 text-red-700 rounded-2xl text-xs flex items-start gap-2 animate-fade-in">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success ? (
          <div className="flex flex-col items-center justify-center py-16 px-6 text-center space-y-4">
            <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center border border-green-100 animate-in scale-in-90 duration-300">
              <Check className="w-8 h-8 text-green-500 stroke-[3px]" />
            </div>
            <div>
              <h4 className="text-lg font-bold text-gray-900 font-display">Review Submitted!</h4>
              <p className="text-xs text-gray-500 mt-1">Thank you for sharing your feedback.</p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Step 1: Rating */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                Step 1: Rate this product
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = hoverRating ? star <= hoverRating : star <= rating;
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(star)}
                      className="transition-transform hover:scale-110 focus:outline-none"
                    >
                      <Star
                        className={`w-9 h-9 transition-colors ${
                          active
                            ? "fill-amber-400 text-amber-400 drop-shadow-[0_1px_3px_rgba(251,191,36,0.2)]"
                            : "text-gray-200"
                        }`}
                      />
                    </button>
                  );
                })}
                {rating > 0 && (
                  <span className="text-xs font-semibold text-gray-500 ml-2 animate-fade-in">
                    {rating} / 5
                  </span>
                )}
              </div>
            </div>

            {/* Step 2: Comment */}
            <div className="space-y-2">
              <div className="flex justify-between items-baseline">
                <label
                  htmlFor="review-comment"
                  className="block text-xs font-bold text-gray-700 uppercase tracking-wider"
                >
                  Step 2: Share your thoughts
                </label>
                <span className="text-[10px] text-gray-400 font-medium">
                  {comment.length} / 1000
                </span>
              </div>
              <textarea
                id="review-comment"
                rows={4}
                required
                maxLength={1000}
                placeholder="What did you like or dislike? How was the quality?"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm
                           focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500
                           placeholder-gray-400 resize-none transition-all"
              />
            </div>

            {/* Step 3: Photos */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                Step 3: Add photos (optional)
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[0, 1, 2].map((idx) => {
                  const url = uploadedUrls[idx] || null;
                  const isUploading = uploadingIndex === idx;

                  // Show slot if it has a URL, is currently uploading, or is the first empty slot
                  const isVisible = url !== null || isUploading || idx === uploadedUrls.length;

                  if (!isVisible) return null;

                  return (
                    <ImageSlot
                      key={idx}
                      index={idx}
                      url={url}
                      uploading={isUploading}
                      onUpload={(file) => handleImageUpload(file, idx)}
                      onRemove={() => handleRemoveImage(idx)}
                    />
                  );
                })}
              </div>
              <p className="text-[10px] text-gray-400">
                JPEG/PNG only, max 5MB. Up to 3 photos.
              </p>
            </div>

            {/* Footer buttons */}
            <div className="flex justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={onClose}
                disabled={submitting}
                className="rounded-xl"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting || rating === 0 || !comment.trim()}
                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-5 font-semibold transition-all shadow-md shadow-indigo-600/10"
              >
                {submitting ? (
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Submitting...
                  </span>
                ) : (
                  "Submit Review"
                )}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
