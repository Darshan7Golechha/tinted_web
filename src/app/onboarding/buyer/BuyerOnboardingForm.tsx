"use client";

import { useState, useTransition, useRef } from "react";
import { completeBuyerOnboarding } from "./actions";
import { Camera, Loader2, User } from "lucide-react";
import Image from "next/image";

export default function BuyerOnboardingForm({ prefillName }: { prefillName: string }) {
  const [isPending, startTransition] = useTransition();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const isBusy = isPending || isSubmitting;

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload/avatar", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) setError(json.error ?? "Upload failed.");
      else setAvatarUrl(json.url);
    } catch {
      setError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isBusy) return;
    setError(null);
    setIsSubmitting(true);
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        const result = await completeBuyerOnboarding({
          full_name: fd.get("full_name") as string,
          avatar_url: avatarUrl ?? undefined,
        });
        if (result?.error) {
          setError(result.error);
          setIsSubmitting(false);
        }
      } catch {
        setError("Failed to save profile.");
        setIsSubmitting(false);
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-6"
    >
      {/* Avatar */}
      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="relative w-24 h-24 rounded-full bg-gray-100 border-2 border-dashed
                     border-gray-300 hover:border-indigo-400 flex items-center
                     justify-center overflow-hidden group transition-colors"
        >
          {avatarUrl ? (
            <Image src={avatarUrl} alt="Your avatar" fill className="object-cover" />
          ) : (
            <User className="w-8 h-8 text-gray-400 group-hover:text-indigo-400 transition-colors" />
          )}
          <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100
                          transition-opacity flex items-center justify-center">
            {uploading
              ? <Loader2 className="w-5 h-5 text-white animate-spin" />
              : <Camera className="w-5 h-5 text-white" />}
          </div>
        </button>
        <p className="text-xs text-gray-400">
          {uploading ? "Uploading…" : "Add a photo (optional)"}
        </p>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {/* Name */}
      <div>
        <label htmlFor="full_name" className="block text-sm font-medium text-gray-700 mb-1">
          Display name <span className="text-red-500">*</span>
        </label>
        <input
          id="full_name"
          name="full_name"
          type="text"
          required
          defaultValue={prefillName}
          maxLength={100}
          className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm
                     focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="Your name"
        />
        <p className="mt-1 text-xs text-gray-400">
          Shown on your reviews and wishlists.
        </p>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
      )}

      <button
        type="submit"
        disabled={isBusy || uploading}
        className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold
                   text-white hover:bg-indigo-700 disabled:opacity-50
                   disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
      >
        {isBusy ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" /> Saving…
          </>
        ) : (
          "Continue to Tinted"
        )}
      </button>
    </form>
  );
}
