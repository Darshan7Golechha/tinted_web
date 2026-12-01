"use client";

import { useState, useTransition, useRef, useCallback } from "react";
import { saveSellerStep1, saveSellerStep2, saveSellerStep3, skipKYC } from "./actions";
import { Check, Loader2, Store, Tag, ShieldCheck, ChevronRight, Camera, Upload, CheckCircle2, X } from "lucide-react";
import Image from "next/image";

// ─── Fixed tag list (from PRD) ───────────────────────────────────────────────
const SPECIALIZATION_TAGS = [
  "Wedding & Bridal", "Corporate Gifting", "Birthday Gifts", "Anniversary Gifts",
  "Festive / Diwali", "Festive / Rakhi", "Festive / Christmas", "Eco-Friendly",
  "Handmade Jewelry", "Home Décor", "Wall Art", "Custom Portraits",
  "Personalized Gifts", "Baby & Newborn", "Kids & Toys", "Candles & Fragrance",
  "Ceramics & Pottery", "Textiles & Fabric", "Leather Goods", "Paper & Stationery",
  "Digital Products", "Hampers & Gift Boxes", "Bulk Ready", "Quick Turnaround (48h)",
  "Luxury / Premium", "Under ₹500", "Pan-India Delivery",
] as const;

// ─── Photo upload hook ───────────────────────────────────────────────────────
function usePhotoUpload(endpoint: string) {
  const [url, setUrl]         = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError]     = useState<string | null>(null);

  const upload = useCallback(async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res  = await fetch(endpoint, { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) setError(json.error ?? "Upload failed.");
      else setUrl(json.url);
    } catch {
      setError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }, [endpoint]);

  return { url, uploading, error, upload, setUrl };
}

// ─── Photo picker component ──────────────────────────────────────────────────
function PhotoPicker({
  label,
  hint,
  url,
  uploading,
  error,
  onFileSelect,
  aspectRatio = "square",
}: {
  label: string;
  hint?: string;
  url: string | null;
  uploading: boolean;
  error: string | null;
  onFileSelect: (file: File) => void;
  aspectRatio?: "square" | "banner";
}) {
  const ref = useRef<HTMLInputElement>(null);
  const isSquare = aspectRatio === "square";

  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-2">
        {label}
        <span className="ml-1 text-xs font-normal text-gray-400">(optional)</span>
      </label>
      <button
        type="button"
        onClick={() => ref.current?.click()}
        disabled={uploading}
        className={`
          relative w-full border-2 border-dashed border-gray-300 rounded-xl
          hover:border-indigo-400 transition-colors overflow-hidden
          flex items-center justify-center bg-gray-50
          ${isSquare ? "h-32 w-32" : "h-32"}
          ${uploading ? "cursor-wait" : "cursor-pointer"}
        `}
      >
        {url ? (
          <Image src={url} alt={label} fill className="object-cover" />
        ) : uploading ? (
          <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
        ) : (
          <div className="text-center space-y-1 px-4">
            <Upload className="w-6 h-6 text-gray-400 mx-auto" />
            <p className="text-xs text-gray-400">{hint ?? "Click to upload"}</p>
          </div>
        )}
      </button>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
      <input
        ref={ref}
        type="file"
        accept="image/jpeg,image/png"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFileSelect(file);
        }}
      />
    </div>
  );
}

// ─── Step progress bar ───────────────────────────────────────────────────────
function StepIndicator({ current }: { current: number }) {
  return (
    <div className="flex items-center gap-2 justify-center mb-8">
      {[1, 2, 3].map((s) => (
        <div key={s} className="flex items-center gap-2">
          <div
            className={`
              w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold
              transition-colors
              ${s < current ? "bg-indigo-600 text-white"
                : s === current ? "bg-indigo-600 text-white ring-4 ring-indigo-100"
                : "bg-gray-200 text-gray-500"}
            `}
          >
            {s < current ? <Check className="w-4 h-4" /> : s}
          </div>
          {s < 3 && (
            <div className={`w-12 h-1 rounded-full ${s < current ? "bg-indigo-600" : "bg-gray-200"}`} />
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Main wizard ─────────────────────────────────────────────────────────────
interface Props {
  currentStep: number;
  initialData: {
    store_name?: string | null;
    store_slug?: string | null;
    slug_changed_at?: string | null;
    bio?: string | null;
    cover_photo_url?: string | null;
    profile_photo_url?: string | null;
    city?: string | null;
    state?: string | null;
    specialization_tags?: string[] | null;
  } | null;
}

export default function SellerWizard({ currentStep: initialStep, initialData }: Props) {
  const [step, setStep]       = useState(initialStep);
  const [isPending, startTransition] = useTransition();
  const [error, setError]     = useState<string | null>(null);

  // Step 1 photo uploaders
  const cover   = usePhotoUpload("/api/upload/seller-photo?type=cover");
  const profile = usePhotoUpload("/api/upload/seller-photo?type=profile");

  // Step 2 tag state
  const [selectedTags, setSelectedTags] = useState<string[]>(
    initialData?.specialization_tags ?? []
  );

  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  // Step 3 document state
  const [documents, setDocuments] = useState<{
    document_type: "id_proof" | "address_proof" | "gst_certificate" | "company_reg";
    file_url: string;
    file_name: string;
  }[]>([]);
  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null);
  const docInputRef = useRef<HTMLInputElement>(null);
  const [selectedDocType, setSelectedDocType] = useState<"id_proof" | "address_proof" | "gst_certificate">("id_proof");

  async function handleDocUpload(file: File) {
    setError(null);
    setUploadingDoc(selectedDocType);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("documentType", selectedDocType);

      const res = await fetch("/api/upload/kyc-document", {
        method: "POST",
        body: fd,
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to upload document.");
      }

      setDocuments((prev) => [
        ...prev.filter((d) => d.document_type !== selectedDocType),
        {
          document_type: selectedDocType,
          file_url: json.url,
          file_name: json.fileName,
        },
      ]);
    } catch (err: any) {
      setError(err.message || "Failed to upload document.");
    } finally {
      setUploadingDoc(null);
    }
  }

  // ── Step 1 ───────────────────────────────────────────────────────────────
  if (step === 1) {
    return (
      <div className="space-y-6">
        <div className="text-center">
          <div className="inline-flex p-3 bg-indigo-50 rounded-2xl mb-3">
            <Store className="w-8 h-8 text-indigo-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Your store identity</h1>
          <p className="text-gray-500 mt-1 text-sm">This is how buyers will find you.</p>
        </div>

        <StepIndicator current={1} />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            const fd = new FormData(e.currentTarget);
            startTransition(async () => {
              const res = await saveSellerStep1({
                store_name:        fd.get("store_name") as string,
                bio:               fd.get("bio") as string,
                cover_photo_url:   cover.url ?? "",
                profile_photo_url: profile.url ?? "",
              });
              if (res?.success) setStep(2);
              else if (res?.error) setError(res.error);
            });
          }}
          className="bg-white rounded-3xl shadow-sm border border-gray-200 p-8 space-y-5"
        >
          {/* Cover photo */}
          <PhotoPicker
            label="Cover photo"
            hint="1200×400px recommended"
            url={cover.url ?? (initialData?.cover_photo_url ?? null)}
            uploading={cover.uploading}
            error={cover.error}
            onFileSelect={cover.upload}
            aspectRatio="banner"
          />

          {/* Profile photo */}
          <PhotoPicker
            label="Profile photo"
            hint="400×400px · shown next to your store name"
            url={profile.url ?? (initialData?.profile_photo_url ?? null)}
            uploading={profile.uploading}
            error={profile.error}
            onFileSelect={profile.upload}
            aspectRatio="square"
          />

          {/* Store name */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Store name <span className="text-red-500">*</span>
            </label>
            <input
              name="store_name"
              required
              defaultValue={initialData?.store_name ?? ""}
              maxLength={60}
              placeholder="E.g. Earthy Elegance"
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm
                         focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
            {/* Show locked slug if already generated */}
            {initialData?.store_slug && (
              <p className="mt-1 text-xs text-gray-400">
                Your store URL:{" "}
                <span className="font-mono text-indigo-600">
                  tinted.in/shop/{initialData.store_slug}
                </span>
                {initialData.slug_changed_at && (
                  <span className="ml-1 text-gray-400">(locked)</span>
                )}
              </p>
            )}
          </div>

          {/* Bio */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Store story{" "}
              <span className="font-normal text-gray-400">(optional, max 500 chars)</span>
            </label>
            <textarea
              name="bio"
              rows={3}
              defaultValue={initialData?.bio ?? ""}
              maxLength={500}
              placeholder="Tell buyers the story behind your crafts…"
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm
                         focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          <button
            type="submit"
            disabled={isPending || cover.uploading || profile.uploading}
            className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold
                       hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed
                       transition-colors flex items-center justify-center gap-2"
          >
            {isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>Continue <ChevronRight className="w-4 h-4" /></>
            )}
          </button>
        </form>
      </div>
    );
  }

  // ── Step 2 ───────────────────────────────────────────────────────────────
  if (step === 2) {
    return (
      <div className="space-y-6">
        <div className="text-center">
          <div className="inline-flex p-3 bg-indigo-50 rounded-2xl mb-3">
            <Tag className="w-8 h-8 text-indigo-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">What do you make?</h1>
          <p className="text-gray-500 mt-1 text-sm">
            Helps buyers discover you in the right searches.
          </p>
        </div>

        <StepIndicator current={2} />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            const fd = new FormData(e.currentTarget);
            startTransition(async () => {
              const res = await saveSellerStep2({
                city:                fd.get("city") as string,
                state:               fd.get("state") as string,
                specialization_tags: selectedTags,
              });
              if (res?.success) setStep(3);
              else if (res?.error) setError(res.error);
            });
          }}
          className="bg-white rounded-3xl shadow-sm border border-gray-200 p-8 space-y-6"
        >
          {/* Location */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                City <span className="text-red-500">*</span>
              </label>
              <input
                name="city"
                required
                defaultValue={initialData?.city ?? ""}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm
                           focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                placeholder="Jaipur"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                State <span className="text-red-500">*</span>
              </label>
              <input
                name="state"
                required
                defaultValue={initialData?.state ?? ""}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm
                           focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                placeholder="Rajasthan"
              />
            </div>
          </div>

          {/* Specialisation tag grid */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Specialisations{" "}
              <span className="font-normal text-gray-400">(select at least one)</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {SPECIALIZATION_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`
                      px-3 py-1.5 rounded-full text-xs font-medium border transition-colors
                      ${active
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "bg-white text-gray-600 border-gray-300 hover:border-indigo-400 hover:text-indigo-600"}
                    `}
                  >
                    {active && <Check className="w-3 h-3 inline mr-1" />}
                    {tag}
                  </button>
                );
              })}
            </div>
            {selectedTags.length === 0 && (
              <p className="mt-2 text-xs text-gray-400">
                Select the categories that best describe your work.
              </p>
            )}
            {selectedTags.length > 0 && (
              <p className="mt-2 text-xs text-indigo-600">
                {selectedTags.length} selected
              </p>
            )}
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="flex-1 py-3 rounded-xl border border-gray-200 text-sm
                         font-medium text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={isPending || selectedTags.length === 0}
              className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-bold
                         hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed
                         transition-colors flex items-center justify-center gap-2"
            >
              {isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>Almost done <ChevronRight className="w-4 h-4" /></>
              )}
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ── Step 3 ───────────────────────────────────────────────────────────────
  if (step === 3) {
    return (
      <div className="space-y-6">
        <div className="text-center">
          <div className="inline-flex p-3 bg-green-50 rounded-2xl mb-3">
            <ShieldCheck className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Verify your identity</h1>
          <p className="text-gray-500 mt-1 text-sm">Required to receive payouts.</p>
        </div>

        <StepIndicator current={3} />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            const fd = new FormData(e.currentTarget);
            startTransition(async () => {
              const res = await saveSellerStep3({
                pan:               fd.get("pan") as string,
                bank_account_no:   fd.get("bank_account_no") as string,
                bank_ifsc:         fd.get("bank_ifsc") as string,
                bank_account_name: fd.get("bank_account_name") as string,
                gst_number:        fd.get("gst_number") as string,
                documents:         documents,
              });
              if (res?.error) setError(res.error);
            });
          }}
          className="bg-white rounded-3xl shadow-sm border border-gray-200 p-8 space-y-5"
        >
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              PAN number <span className="text-red-500">*</span>
            </label>
            <input
              name="pan"
              required
              maxLength={10}
              placeholder="ABCDE1234F"
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm
                         uppercase tracking-widest focus:ring-2 focus:ring-indigo-500
                         focus:outline-none font-mono"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Account holder name <span className="text-red-500">*</span>
            </label>
            <input
              name="bank_account_name"
              required
              placeholder="Name as per bank account"
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm
                         focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Bank account number <span className="text-red-500">*</span>
            </label>
            <input
              name="bank_account_no"
              required
              minLength={9}
              maxLength={18}
              placeholder="000000000000"
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm
                         font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              IFSC code <span className="text-red-500">*</span>
            </label>
            <input
              name="bank_ifsc"
              required
              maxLength={11}
              placeholder="SBIN0001234"
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm
                         uppercase font-mono focus:ring-2 focus:ring-indigo-500
                         focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              GST number{" "}
              <span className="font-normal text-gray-400">(optional)</span>
            </label>
            <input
              name="gst_number"
              maxLength={15}
              placeholder="22AAAAA0000A1Z5"
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm
                         uppercase font-mono focus:ring-2 focus:ring-indigo-500
                         focus:outline-none"
            />
          </div>

          {/* Verification Documents Upload Section */}
          <div className="pt-2 border-t space-y-3">
            <label className="block text-sm font-semibold text-gray-700">
              Verification Documents <span className="font-normal text-gray-400">(ID proof, Address proof, GST cert)</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { type: "id_proof" as const, label: "ID Proof (PAN / Aadhaar)" },
                { type: "address_proof" as const, label: "Address / Business Proof" },
                { type: "gst_certificate" as const, label: "GST Certificate (Optional)" },
              ].map((docItem) => {
                const uploaded = documents.find((d) => d.document_type === docItem.type);
                const isUploading = uploadingDoc === docItem.type;

                return (
                  <div
                    key={docItem.type}
                    className="p-3 border rounded-xl bg-gray-50 flex flex-col justify-between space-y-2 text-xs"
                  >
                    <span className="font-semibold text-gray-700">{docItem.label}</span>

                    {uploaded ? (
                      <div className="flex items-center justify-between bg-white border border-green-200 p-2 rounded-lg text-green-700">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <CheckCircle2 className="w-3.5 h-3.5 text-green-600 shrink-0" />
                          <span className="truncate text-[11px] font-medium">{uploaded.file_name}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDocuments((prev) => prev.filter((d) => d.document_type !== docItem.type))}
                          className="text-gray-400 hover:text-red-500 ml-1"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isUploading}
                        onClick={() => {
                          setSelectedDocType(docItem.type);
                          docInputRef.current?.click();
                        }}
                        className="flex items-center justify-center gap-1.5 py-2 border border-indigo-200 bg-white text-indigo-600 rounded-lg hover:bg-indigo-50 font-semibold transition-colors disabled:opacity-50"
                      >
                        {isUploading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <>
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload File</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <input
              ref={docInputRef}
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleDocUpload(file);
                e.target.value = "";
              }}
            />
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
            <p className="text-xs text-amber-700">
              Your PAN and bank account details are encrypted before storage and
              are only used for payout processing and tax compliance.
            </p>
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold
                       hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed
                       transition-colors flex items-center justify-center gap-2 shadow-lg
                       shadow-indigo-100"
          >
            {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Verify & go to dashboard"}
          </button>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="flex-1 py-2.5 text-sm border border-gray-200 rounded-xl
                         text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Back
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  const res = await skipKYC();
                  if (res?.error) setError(res.error);
                })
              }
              className="flex-1 py-2.5 text-sm text-gray-400 hover:text-gray-600
                         transition-colors"
            >
              Skip — do this later
            </button>
          </div>
        </form>
      </div>
    );
  }

  return null;
}
