"use client";

import { useState, useTransition } from "react";
import { Store, ShieldCheck, User, MapPin, Phone, Mail, Image as ImageIcon, Save, Loader2, CheckCircle2, AlertTriangle, ExternalLink } from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import Link from "next/link";
import { updateSellerProfileSettingsAction } from "./actions";

interface Props {
  initialSeller: {
    store_name: string;
    store_slug: string | null;
    bio: string | null;
    city: string;
    state: string;
    cover_photo_url: string | null;
    kyc_status: string;
  };
  userEmail: string;
  userPhone: string | null;
}

export default function SettingsFormClient({ initialSeller, userEmail, userPhone }: Props) {
  const [isPending, startTransition] = useTransition();

  const [storeName, setStoreName] = useState(initialSeller.store_name || "");
  const [storeSlug, setStoreSlug] = useState(initialSeller.store_slug || "");
  const [bio, setBio] = useState(initialSeller.bio || "");
  const [city, setCity] = useState(initialSeller.city || "");
  const [state, setState] = useState(initialSeller.state || "");
  const [coverPhotoUrl, setCoverPhotoUrl] = useState(initialSeller.cover_photo_url || "");
  const [phone, setPhone] = useState(userPhone || "");

  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const isBusy = isPending || isSubmitting;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    setSuccessMessage(null);
    setErrorMessage(null);
    setIsSubmitting(true);

    startTransition(async () => {
      try {
        const res = await updateSellerProfileSettingsAction({
          storeName,
          storeSlug,
          bio,
          city,
          state,
          coverPhotoUrl,
          phone,
        });

        if (res.success) {
          setSuccessMessage("Shop profile settings saved successfully! All updates are live throughout Tinted.");
        } else {
          setErrorMessage(res.error || "Failed to update shop settings.");
        }
      } catch {
        setErrorMessage("Failed to update shop settings.");
      } finally {
        setIsSubmitting(false);
      }
    });
  };

  const previewSlug = (storeSlug || storeName)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-");

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* Main Form Area */}
      <div className="md:col-span-2 space-y-6">
        {/* Status Alerts */}
        {successMessage && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-semibold flex items-start gap-2.5 shadow-2xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p>{successMessage}</p>
              {previewSlug && (
                <Link href={`/shop/${previewSlug}`} target="_blank" className="text-emerald-700 font-bold underline block">
                  View your updated storefront page &rarr;
                </Link>
              )}
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs font-semibold flex items-center gap-2.5 shadow-2xs">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Store Identity Card */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xs">
          <div className="flex items-center justify-between border-b pb-4">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                <Store className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-base">Store Identity</h3>
                <p className="text-xs text-gray-500">Public details displayed on your storefront and products</p>
              </div>
            </div>
            {previewSlug && (
              <Link 
                href={`/shop/${previewSlug}`} 
                target="_blank"
                className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1 shrink-0"
              >
                View Public Storefront <ExternalLink className="w-3 h-3" />
              </Link>
            )}
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="storeName" className="text-xs font-bold text-gray-700">Store Name *</Label>
                <Input
                  id="storeName"
                  required
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="e.g. Royal Jaipur Handicrafts"
                  className="bg-gray-50/50 rounded-xl border-gray-200 text-xs sm:text-sm focus:bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="storeSlug" className="text-xs font-bold text-gray-700">Store Handle / Slug</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-gray-400">@</span>
                  <Input
                    id="storeSlug"
                    value={storeSlug}
                    onChange={(e) => setStoreSlug(e.target.value)}
                    placeholder="royal-jaipur-crafts"
                    className="bg-gray-50/50 rounded-xl border-gray-200 text-xs sm:text-sm pl-7 font-mono focus:bg-white"
                  />
                </div>
                <p className="text-[11px] text-gray-400 font-mono">tinted.com/shop/{previewSlug || "your-store"}</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bio" className="text-xs font-bold text-gray-700">Store Description / Artisan Story</Label>
              <textarea
                id="bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Share your craft tradition, materials used, and story behind your products..."
                className="w-full bg-gray-50/50 rounded-xl border border-gray-200 p-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary focus:bg-white transition-all resize-none"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="coverPhoto" className="text-xs font-bold text-gray-700 flex items-center gap-1">
                <ImageIcon className="w-3.5 h-3.5 text-gray-400" /> Store Banner / Cover Image URL
              </Label>
              <Input
                id="coverPhoto"
                type="url"
                value={coverPhotoUrl}
                onChange={(e) => setCoverPhotoUrl(e.target.value)}
                placeholder="https://images.unsplash.com/photo-..."
                className="bg-gray-50/50 rounded-xl border-gray-200 text-xs sm:text-sm focus:bg-white"
              />
              {coverPhotoUrl && (
                <div className="mt-2 h-24 rounded-xl overflow-hidden border border-gray-200 bg-gray-100 relative">
                  <img src={coverPhotoUrl} alt="Cover preview" className="w-full h-full object-cover" />
                  <span className="absolute bottom-1 right-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded">Cover Preview</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Location & Contact Information Card */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xs">
          <div className="flex items-center gap-2 border-b pb-4">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-base">Contact & Location</h3>
              <p className="text-xs text-gray-500">Business address and customer support details</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="city" className="text-xs font-bold text-gray-700">City / Origin Town</Label>
                <Input
                  id="city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Jaipur"
                  className="bg-gray-50/50 rounded-xl border-gray-200 text-xs sm:text-sm focus:bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="state" className="text-xs font-bold text-gray-700">State / Region</Label>
                <Input
                  id="state"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="e.g. Rajasthan"
                  className="bg-gray-50/50 rounded-xl border-gray-200 text-xs sm:text-sm focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="phone" className="text-xs font-bold text-gray-700 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-gray-400" /> Support Phone Number
                </Label>
                <Input
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="bg-gray-50/50 rounded-xl border-gray-200 text-xs sm:text-sm focus:bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-bold text-gray-700 flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-gray-400" /> Registered Business Email
                </Label>
                <Input
                  id="email"
                  disabled
                  value={userEmail}
                  className="bg-gray-100 rounded-xl border-gray-200 text-xs sm:text-sm text-gray-500 cursor-not-allowed"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="submit"
            disabled={isBusy}
            className="bg-primary hover:bg-primary/90 text-white font-bold rounded-xl text-xs sm:text-sm py-2.5 px-6 shadow-md transition-all flex items-center gap-2"
          >
            {isBusy ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Saving Changes...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" /> Save Storefront Settings
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Right Sidebar Details & Store Badge Preview */}
      <div className="space-y-6">
        {/* Live Public Card Preview */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4 shadow-2xs">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Live Store Card Preview</p>

          <div className="border border-gray-200 rounded-2xl overflow-hidden bg-white shadow-sm">
            <div className="h-20 bg-gradient-to-r from-stone-800 to-indigo-900 relative">
              {coverPhotoUrl && <img src={coverPhotoUrl} alt="" className="w-full h-full object-cover" />}
            </div>
            <div className="p-4 space-y-2 relative">
              <div className="-mt-8 w-12 h-12 rounded-xl bg-white border-2 border-white shadow-md flex items-center justify-center font-bold text-indigo-700 text-sm font-display uppercase">
                {storeName ? storeName.substring(0, 2) : "TS"}
              </div>
              <h4 className="font-bold text-gray-900 text-sm leading-tight">{storeName || "Your Store Name"}</h4>
              <p className="text-xs text-gray-500 font-mono">@{previewSlug || "handle"}</p>
              <p className="text-xs text-gray-600 line-clamp-2 italic">
                &quot;{bio || "Your artisan story will appear here..."}&quot;
              </p>
              <div className="text-[11px] text-gray-500 pt-2 border-t flex items-center gap-1">
                <MapPin className="w-3 h-3 text-gray-400" />
                <span>{city && state ? `${city}, ${state}` : "Craft Origin"}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Verification & Account Quick Info */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between border-b pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <h4 className="font-bold text-gray-900 text-xs sm:text-sm">Verification Status</h4>
            </div>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border ${
              initialSeller.kyc_status === "approved"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-amber-50 text-amber-700 border-amber-200"
            }`}>
              {initialSeller.kyc_status || "Pending"}
            </span>
          </div>

          <p className="text-xs text-gray-500 leading-relaxed">
            Identity & KYC documents can be updated in the dedicated verification hub.
          </p>

          <Link href="/dashboard/kyc" className="inline-block pt-1">
            <Button variant="outline" size="sm" className="rounded-xl text-xs font-semibold w-full">
              Manage KYC Documents
            </Button>
          </Link>
        </div>
      </div>
    </form>
  );
}
