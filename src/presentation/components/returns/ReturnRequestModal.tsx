"use client";

import { useState, useRef } from "react";
import { UploadCloud, Loader2, X, AlertTriangle, Check } from "lucide-react";
import { Button } from "@/presentation/components/ui/button";

interface ReturnRequestModalProps {
  orderId: string;
  onSuccess: (returnRequest: any) => void;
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
          <img src={url} alt={`Evidence image ${index + 1}`} className="w-full h-full object-cover" />
        ) : uploading ? (
          <Loader2 className="w-5 h-5 text-indigo-500 animate-spin" />
        ) : (
          <div className="text-center p-1">
            <UploadCloud className="w-5 h-5 text-gray-400 mx-auto mb-1" />
            <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Add Photo</span>
          </div>
        )}
      </button>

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

export function ReturnRequestModal({
  orderId,
  onSuccess,
  onClose,
}: ReturnRequestModalProps) {
  const [reason, setReason] = useState<"damaged" | "wrong_item">("damaged");
  const [description, setDescription] = useState<string>("");
  const [uploadedUrls, setUploadedUrls] = useState<string[]>([]);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);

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

      // Reusing review-image uploader for convenience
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

  function handleRemoveImage(index: number) {
    setUploadedUrls((prev) => prev.filter((_, i) => i !== index));
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (uploadedUrls.length === 0) {
      setError("At least one evidence photo is required.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/orders/${orderId}/return`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason,
          description: description || null,
          images: uploadedUrls,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to submit return request.");
      }

      setSuccess(true);
      setTimeout(() => {
        onSuccess(json.data);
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
            <h3 className="text-lg font-bold text-gray-900 font-display">Submit Return Request</h3>
            <p className="text-xs text-gray-500 mt-1">Please provide evidence for your return request.</p>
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
              <h4 className="text-lg font-bold text-gray-900 font-display">Return Submitted!</h4>
              <p className="text-xs text-gray-500 mt-1">The seller has 48 hours to accept or dispute your request.</p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Step 1: Reason */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                Step 1: Reason for return
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setReason("damaged")}
                  className={`px-4 py-3 rounded-xl border text-xs font-bold text-left transition-all ${
                    reason === "damaged"
                      ? "border-indigo-600 bg-indigo-50/40 text-indigo-700 ring-2 ring-indigo-500/10"
                      : "border-gray-200 hover:bg-gray-50 text-gray-600"
                  }`}
                >
                  <p>Damaged Item</p>
                  <span className="text-[10px] text-gray-400 font-normal mt-0.5 block">Arrived broken or torn</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReason("wrong_item")}
                  className={`px-4 py-3 rounded-xl border text-xs font-bold text-left transition-all ${
                    reason === "wrong_item"
                      ? "border-indigo-600 bg-indigo-50/40 text-indigo-700 ring-2 ring-indigo-500/10"
                      : "border-gray-200 hover:bg-gray-50 text-gray-600"
                  }`}
                >
                  <p>Wrong Item</p>
                  <span className="text-[10px] text-gray-400 font-normal mt-0.5 block">Received different product</span>
                </button>
              </div>
            </div>

            {/* Step 2: Description */}
            <div className="space-y-2">
              <div className="flex justify-between items-baseline">
                <label
                  htmlFor="return-description"
                  className="block text-xs font-bold text-gray-700 uppercase tracking-wider"
                >
                  Step 2: Describe the issue (optional)
                </label>
                <span className="text-[10px] text-gray-400 font-medium">
                  {description.length} / 500
                </span>
              </div>
              <textarea
                id="return-description"
                rows={3}
                maxLength={500}
                placeholder="Describe what is wrong with the product..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm
                           focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500
                           placeholder-gray-400 resize-none transition-all"
              />
            </div>

            {/* Step 3: Photos */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                Step 3: Add evidence photos
              </label>
              <div className="grid grid-cols-5 gap-2">
                {[0, 1, 2, 3, 4].map((idx) => {
                  const url = uploadedUrls[idx] || null;
                  const isUploading = uploadingIndex === idx;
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
                JPEG/PNG only, max 5MB. 1 to 5 photos required.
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
                disabled={submitting || uploadedUrls.length === 0}
                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-5 font-semibold transition-all shadow-md"
              >
                {submitting ? (
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Submitting...
                  </span>
                ) : (
                  "Submit Return"
                )}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
