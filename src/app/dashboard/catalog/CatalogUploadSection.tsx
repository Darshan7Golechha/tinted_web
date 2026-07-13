"use client";

import { useState, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  UploadCloud, CheckCircle2,
  AlertTriangle, Loader2, RefreshCw,
} from "lucide-react";

interface Props {
  hasCatalog: boolean;
  storeSlug: string | null;
  uploadsToday: number;
}

const MAX_PER_DAY = 3;
const MAX_MB      = 20;

export default function CatalogUploadSection({
  hasCatalog,
  storeSlug,
  uploadsToday,
}: Props) {
  const router            = useRouter();
  const [isPending, start] = useTransition();
  const [uploading, setUploading] = useState(false);
  const [error, setError]   = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const remainingUploads = MAX_PER_DAY - uploadsToday;
  const atLimit          = remainingUploads <= 0;

  async function handleFile(file: File) {
    setError(null);
    setSuccess(false);

    if (file.type !== "application/pdf") {
      setError("Only PDF files are accepted.");
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(`File must be under ${MAX_MB} MB.`);
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res  = await fetch("/api/seller/catalog", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Upload failed.");
      } else {
        setSuccess(true);
        start(() => { router.refresh(); });
      }
    } catch {
      setError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Status card */}
      {hasCatalog && !success && (
        <div className="flex items-start gap-3 bg-green-50 border border-green-200 rounded-xl p-4">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-green-900">Catalog is live</p>
            <p className="text-xs text-green-700 mt-0.5">
              Buyers can download it from your storefront.
              {storeSlug && (
                <a
                  href={`/shop/${storeSlug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-1 underline"
                >
                  View storefront
                </a>
              )}
            </p>
          </div>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-3 bg-green-50 border border-green-200 rounded-xl p-4">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <p className="text-sm font-semibold text-green-900">
            Catalog uploaded and watermarked successfully.
          </p>
        </div>
      )}

      {/* Rate limit info */}
      <div className="flex items-center justify-between text-xs text-gray-400">
        <span>Uploads today: {uploadsToday} / {MAX_PER_DAY}</span>
        {atLimit && (
          <span className="text-amber-600 font-medium flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            Limit reached — resets in 24 hours
          </span>
        )}
      </div>

      {/* Upload area */}
      <button
        type="button"
        disabled={atLimit || uploading}
        onClick={() => fileRef.current?.click()}
        className={`
          w-full border-2 border-dashed rounded-xl p-10
          flex flex-col items-center gap-3 transition-colors
          ${atLimit
            ? "border-gray-200 bg-gray-50 cursor-not-allowed"
            : uploading
              ? "border-indigo-300 bg-indigo-50 cursor-wait"
              : "border-gray-300 hover:border-indigo-400 hover:bg-indigo-50 cursor-pointer"}
        `}
      >
        {uploading ? (
          <>
            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
            <p className="text-sm font-medium text-indigo-700">
              Uploading and watermarking…
            </p>
          </>
        ) : hasCatalog ? (
          <>
            <RefreshCw className="w-8 h-8 text-gray-400" />
            <div className="text-center">
              <p className="text-sm font-medium text-gray-700">
                Replace current catalog
              </p>
              <p className="text-xs text-gray-400 mt-1">PDF only · Max {MAX_MB} MB</p>
            </div>
          </>
        ) : (
          <>
            <UploadCloud className="w-8 h-8 text-gray-400" />
            <div className="text-center">
              <p className="text-sm font-medium text-gray-700">
                Click to upload your catalog
              </p>
              <p className="text-xs text-gray-400 mt-1">PDF only · Max {MAX_MB} MB</p>
            </div>
          </>
        )}
      </button>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          {error}
        </p>
      )}

      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
        <p className="text-xs text-amber-700">
          Your catalog will be automatically watermarked with
          "Downloaded from Tinted.in — [Store Name]" on every page before
          being made available to buyers.
        </p>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}
