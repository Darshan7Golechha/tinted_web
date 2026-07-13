"use client";

import { useState, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  UploadCloud, FileText, Trash2, Loader2,
  AlertTriangle, CheckCircle2, ImagePlus, Plus,
} from "lucide-react";

interface Catalog {
  id: string;
  name: string;
  cover_image_url: string | null;
  created_at: string;
}

interface Props {
  catalogs: Catalog[];
  uploadsToday: number;
}

const MAX_PER_DAY = 3;

export default function CatalogManager({ catalogs: initialCatalogs, uploadsToday }: Props) {
  const router              = useRouter();
  const [, start]           = useTransition();
  const [catalogs, setCatalogs] = useState(initialCatalogs);
  const [showForm, setShowForm] = useState(false);

  // ── Upload form state ──────────────────────────────────────────────────────
  const [catalogName, setCatalogName]     = useState("");
  const [pdfFile, setPdfFile]             = useState<File | null>(null);
  const [coverFile, setCoverFile]         = useState<File | null>(null);
  const [coverPreview, setCoverPreview]   = useState<string | null>(null);
  const [uploading, setUploading]         = useState(false);
  const [formError, setFormError]         = useState<string | null>(null);
  const [formSuccess, setFormSuccess]     = useState(false);

  const pdfRef   = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);

  const remainingUploads = MAX_PER_DAY - uploadsToday;
  const atLimit          = remainingUploads <= 0;

  function handleCoverSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
    e.target.value = "";
  }

  function handlePdfSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPdfFile(file);
    e.target.value = "";
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!pdfFile || !catalogName.trim()) return;

    setFormError(null);
    setFormSuccess(false);
    setUploading(true);

    try {
      const fd = new FormData();
      fd.append("file", pdfFile);
      fd.append("name", catalogName.trim());
      if (coverFile) fd.append("cover_image", coverFile);

      const res  = await fetch("/api/seller/catalog", { method: "POST", body: fd });
      const json = await res.json();

      if (!res.ok) {
        setFormError(json.error ?? "Upload failed.");
        return;
      }

      setFormSuccess(true);
      setShowForm(false);
      setCatalogName("");
      setPdfFile(null);
      setCoverFile(null);
      setCoverPreview(null);
      start(() => router.refresh());
    } catch {
      setFormError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(catalogId: string) {
    if (!confirm("Remove this catalog from your storefront?")) return;
    const res = await fetch(`/api/seller/catalog?id=${catalogId}`, { method: "DELETE" });
    if (res.ok) {
      setCatalogs((prev) => prev.filter((c) => c.id !== catalogId));
    }
  }

  return (
    <div className="space-y-6">
      {/* Rate limit bar */}
      <div className="flex items-center justify-between text-xs text-gray-400">
        <span>Uploads today: {uploadsToday} / {MAX_PER_DAY}</span>
        {atLimit && (
          <span className="text-amber-600 font-medium flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            Limit reached — resets in 24 hours
          </span>
        )}
      </div>

      {/* Existing catalogs grid */}
      {catalogs.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {catalogs.map((catalog) => (
            <div
              key={catalog.id}
              className="bg-white border border-gray-200 rounded-xl overflow-hidden
                         shadow-sm hover:shadow-md transition-shadow group"
            >
              {/* Cover image */}
              <div className="relative aspect-[3/4] bg-gray-100">
                {catalog.cover_image_url ? (
                  <Image
                    src={catalog.cover_image_url}
                    alt={catalog.name}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4">
                    <FileText className="w-10 h-10 text-gray-300" />
                    <span className="text-xs text-gray-400 text-center leading-snug">
                      {catalog.name}
                    </span>
                  </div>
                )}

                {/* Delete overlay */}
                <button
                  onClick={() => handleDelete(catalog.id)}
                  className="absolute top-2 right-2 bg-white rounded-lg p-1.5 shadow
                             border border-gray-200 opacity-0 group-hover:opacity-100
                             transition-opacity hover:bg-red-50"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-500" />
                </button>
              </div>

              {/* Name + upload date */}
              <div className="p-3">
                <p className="text-sm font-semibold text-gray-900 line-clamp-1">
                  {catalog.name}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {new Date(catalog.created_at).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {catalogs.length === 0 && !showForm && (
        <div className="text-center py-16 bg-white border-2 border-dashed border-gray-200 rounded-xl">
          <FileText className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-sm font-medium text-gray-600">No catalogs yet</p>
          <p className="text-xs text-gray-400 mt-1">
            Upload your first catalog to share with buyers.
          </p>
        </div>
      )}

      {/* Add catalog form */}
      {showForm ? (
        <form
          onSubmit={handleUpload}
          className="bg-white border border-gray-200 rounded-xl p-6 space-y-5 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-gray-900">Add new catalog</h3>
            <button
              type="button"
              onClick={() => { setShowForm(false); setFormError(null); }}
              className="text-sm text-gray-400 hover:text-gray-600"
            >
              Cancel
            </button>
          </div>

          {/* Catalog name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Catalog name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={100}
              placeholder="e.g. Corporate Catalogue 2026"
              value={catalogName}
              onChange={(e) => setCatalogName(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm
                         focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Cover image */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Cover image{" "}
              <span className="font-normal text-gray-400">(optional — JPEG or PNG)</span>
            </label>
            <div className="flex items-start gap-4">
              {coverPreview ? (
                <div className="relative w-24 h-32 rounded-xl overflow-hidden border border-gray-200 shrink-0">
                  <Image src={coverPreview} alt="Cover preview" fill className="object-cover" />
                  <button
                    type="button"
                    onClick={() => { setCoverFile(null); setCoverPreview(null); }}
                    className="absolute top-1 right-1 bg-white rounded-md p-0.5 shadow"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-red-500" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => coverRef.current?.click()}
                  className="w-24 h-32 rounded-xl border-2 border-dashed border-gray-300
                             flex flex-col items-center justify-center gap-1
                             hover:border-indigo-400 transition-colors shrink-0"
                >
                  <ImagePlus className="w-5 h-5 text-gray-400" />
                  <span className="text-[10px] text-gray-400">Add cover</span>
                </button>
              )}
              <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                A cover image helps buyers recognise your catalog instantly.
                If not provided, a placeholder will be shown.
                Recommended: portrait orientation, ~600×800px.
              </p>
            </div>
            <input
              ref={coverRef}
              type="file"
              accept="image/jpeg,image/png"
              className="hidden"
              onChange={handleCoverSelect}
            />
          </div>

          {/* PDF upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              PDF file <span className="text-red-500">*</span>
            </label>
            {pdfFile ? (
              <div className="flex items-center gap-3 bg-indigo-50 border border-indigo-200
                              rounded-xl px-4 py-3">
                <FileText className="w-5 h-5 text-indigo-600 shrink-0" />
                <span className="text-sm font-medium text-indigo-800 truncate flex-1">
                  {pdfFile.name}
                </span>
                <button
                  type="button"
                  onClick={() => setPdfFile(null)}
                  className="text-indigo-400 hover:text-red-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => pdfRef.current?.click()}
                className="w-full border-2 border-dashed border-gray-300 rounded-xl py-8
                           flex flex-col items-center gap-2 hover:border-indigo-400
                           transition-colors"
              >
                <UploadCloud className="w-7 h-7 text-gray-400" />
                <span className="text-sm text-gray-500">Click to select PDF</span>
                <span className="text-xs text-gray-400">Max 20 MB</span>
              </button>
            )}
            <input
              ref={pdfRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={handlePdfSelect}
            />
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
            <p className="text-xs text-amber-700">
              Your catalog will be watermarked with "Downloaded from Tinted.in — {"{Store Name}"}"
              on every page before being made available to buyers.
            </p>
          </div>

          {formError && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200
                          rounded-xl px-4 py-3">
              {formError}
            </p>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm
                         font-medium text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading || !pdfFile || !catalogName.trim()}
              className="flex-1 bg-indigo-600 text-white py-2.5 rounded-xl text-sm
                         font-semibold hover:bg-indigo-700 disabled:opacity-50
                         disabled:cursor-not-allowed transition-colors flex items-center
                         justify-center gap-2"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Uploading…
                </>
              ) : (
                "Upload catalog"
              )}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          disabled={atLimit}
          onClick={() => { setShowForm(true); setFormSuccess(false); }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed
                     border-gray-300 text-sm font-medium text-gray-600
                     hover:border-indigo-400 hover:text-indigo-600 transition-colors
                     disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Plus className="w-4 h-4" />
          Add catalog
        </button>
      )}

      {formSuccess && (
        <div className="flex items-center gap-2 bg-green-50 border border-green-200
                        rounded-xl px-4 py-3 text-sm font-medium text-green-800">
          <CheckCircle2 className="w-4 h-4 text-green-600" />
          Catalog uploaded and watermarked successfully.
        </div>
      )}
    </div>
  );
}
