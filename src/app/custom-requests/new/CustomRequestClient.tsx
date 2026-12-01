"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Sparkles,
  Heart,
  Gift,
  Briefcase,
  Package,
  Star,
  Calendar,
  Tag,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  CheckCircle,
  Check,
  AlertTriangle,
  Plus,
  X,
  FileText,
  DollarSign,
  MapPin,
  Clock,
  Zap,
  Sliders,
  Layers,
  ArrowRight,
  Upload,
  Video,
  Image as ImageIcon
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { ALLOWED_CATEGORIES } from "@/domain/orders/entities/custom-request";

// Step 1: Request Types with Metadata & Visual Accents
const REQUEST_TYPES = [
  {
    id: "Custom Handmade Product",
    label: "Custom Product",
    desc: "A bespoke item crafted from scratch by local makers.",
    icon: Sparkles,
    badge: "Bespoke"
  },
  {
    id: "Personalized Gift",
    label: "Personalized Gift",
    desc: "Add names, engraving or custom styling to items.",
    icon: Heart,
    badge: "Engraved"
  },
  {
    id: "Wedding Hampers",
    label: "Wedding Hampers",
    desc: "Themed sets for bridesmaids, welcome, or return gifts.",
    icon: Gift,
    badge: "Wedding"
  },
  {
    id: "Corporate Gifts",
    label: "Corporate Gifting",
    desc: "Logo-branded merchandise, onboarding, or client kits.",
    icon: Briefcase,
    badge: "Branded"
  },
  {
    id: "Bulk Order",
    label: "Bulk Purchase",
    desc: "High volume orders of handmade & catalog items.",
    icon: Package,
    badge: "Volume"
  },
  {
    id: "Festival Gifting",
    label: "Festival Gifting",
    desc: "Diwali, Christmas, Rakhi, or Eid celebrations.",
    icon: Star,
    badge: "Festive"
  },
  {
    id: "Event Return Gifts",
    label: "Event Gifts",
    desc: "Anniversary, baby shower, or birthday giveaways.",
    icon: Calendar,
    badge: "Events"
  },
  {
    id: "Custom Packaging & Branding",
    label: "Branding & Packing",
    desc: "Custom boxes, tags, wrapping, and logo placement.",
    icon: Tag,
    badge: "Packaging"
  },
  {
    id: "Other",
    label: "Other Requests",
    desc: "Unique commissions or hybrid gifting requirements.",
    icon: HelpCircle,
    badge: "Special"
  },
];

const ARTISAN_PREFERENCES = [
  { value: "Let platform decide", label: "Let platform decide (Matches any suitable artisan)" },
  { value: "Only verified artisans", label: "Verified artisans only (KYC approved & active)" },
  { value: "Premium artisans only", label: "Premium artisans only (High ratings & verified)" },
  { value: "Local artisans only", label: "Local artisans only (Matches nearest to my state)" },
];

const STEP_TITLES = [
  { num: 1, label: "Type", title: "What are you looking for?" },
  { num: 2, label: "Details", title: "Describe your vision" },
  { num: 3, label: "Budget", title: "Quantity & Budget" },
  { num: 4, label: "Timeline", title: "Delivery & Location" },
  { num: 5, label: "Preferences", title: "Specifications & Artisan preference" },
];

export default function CustomRequestClient() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [isPending, startTransition] = useTransition();

  // Step 1 State
  const [requestType, setRequestType] = useState("Custom Handmade Product");

  // Step 2 State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [referenceImages, setReferenceImages] = useState<string[]>([]);
  const [newImage, setNewImage] = useState("");
  const [pinterestLink, setPinterestLink] = useState("");
  const [websiteLink, setWebsiteLink] = useState("");
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (referenceImages.length >= 3) {
      setError("Maximum of 3 reference media files allowed.");
      return;
    }

    setIsUploadingMedia(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload/custom-request-media", {
        method: "POST",
        body: formData,
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "File upload failed.");
        return;
      }

      setReferenceImages((prev) => [...prev, json.url]);
    } catch {
      setError("Failed to upload reference media.");
    } finally {
      setIsUploadingMedia(false);
      e.target.value = "";
    }
  };

  // Step 3 State
  const [quantity, setQuantity] = useState("1");
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [isBudgetFlexible, setIsBudgetFlexible] = useState(false);
  const [budgetPerUnit, setBudgetPerUnit] = useState("");

  // Step 4 State
  const [deadline, setDeadline] = useState("");
  const [isUrgent, setIsUrgent] = useState(false);
  const [location, setLocation] = useState("");

  // Step 5 State (Type-Specific Details)
  const [material, setMaterial] = useState("");
  const [dimensions, setDimensions] = useState("");
  const [personalizationType, setPersonalizationType] = useState("None");
  const [companyName, setCompanyName] = useState("");
  const [brandingRequired, setBrandingRequired] = useState(false);
  const [packagingType, setPackagingType] = useState("Standard");
  const [giftPurpose, setGiftPurpose] = useState("Client Gifting");
  const [brideName, setBrideName] = useState("");
  const [groomName, setGroomName] = useState("");
  const [weddingTheme, setWeddingTheme] = useState("Traditional");
  const [occasionName, setOccasionName] = useState("Diwali");
  const [recipientType, setRecipientType] = useState("Friends & Family");
  const [additionalDetails, setAdditionalDetails] = useState("");
  const [artisanPreference, setArtisanPreference] = useState("Let platform decide");

  const [error, setError] = useState<string | null>(null);
  const [successResult, setSuccessResult] = useState<{ id: string; broadcastCount: number } | null>(null);

  // Category selection handler (maintains chronological ordering)
  const handleToggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleAddImage = () => {
    if (!newImage.trim()) return;
    if (referenceImages.length >= 3) {
      setError("Maximum of 3 reference image links allowed.");
      return;
    }
    setReferenceImages((prev) => [...prev, newImage.trim()]);
    setNewImage("");
    setError(null);
  };

  const handleRemoveImage = (index: number) => {
    setReferenceImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleNextStep = () => {
    setError(null);
    if (step === 2) {
      if (!title.trim()) {
        setError("Please enter a request title.");
        return;
      }
      if (selectedCategories.length === 0) {
        setError("Please select at least one category tag.");
        return;
      }
      if (!description.trim()) {
        setError("Please provide a detailed description of your request.");
        return;
      }
    }
    if (step === 3) {
      if (!quantity || parseInt(quantity, 10) <= 0) {
        setError("Quantity must be a positive number.");
        return;
      }
    }
    if (step === 4) {
      if (!location.trim()) {
        setError("Delivery location is required.");
        return;
      }
    }
    setStep((prev) => Math.min(5, prev + 1));
  };

  const handlePrevStep = () => {
    setError(null);
    setStep((prev) => Math.max(1, prev - 1));
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = () => {
    if (isSubmitting) return;
    setError(null);
    setSuccessResult(null);
    setIsSubmitting(true);

    startTransition(async () => {
      try {
        const primaryCategory = selectedCategories[0] || ALLOWED_CATEGORIES[0];

        const typeMetadata: Record<string, any> = {
          categories: selectedCategories,
          pinterestLink: pinterestLink || null,
          websiteLink: websiteLink || null,
          quantity: parseInt(quantity, 10),
          isBudgetFlexible,
          isUrgent,
          artisanPreference,
          location: location.trim(),
        };

        if (requestType === "Custom Handmade Product" || requestType === "Personalized Gift") {
          typeMetadata.material = material;
          typeMetadata.dimensions = dimensions;
          typeMetadata.personalizationType = personalizationType;
        } else if (requestType === "Bulk Order" || requestType === "Corporate Gifts" || requestType === "Custom Packaging & Branding") {
          typeMetadata.companyName = companyName;
          typeMetadata.brandingRequired = brandingRequired;
          typeMetadata.packagingType = packagingType;
          typeMetadata.giftPurpose = giftPurpose;
          if (budgetPerUnit) typeMetadata.budgetPerUnit = parseFloat(budgetPerUnit);
        } else if (requestType === "Wedding Hampers") {
          typeMetadata.brideName = brideName;
          typeMetadata.groomName = groomName;
          typeMetadata.weddingTheme = weddingTheme;
        } else if (requestType === "Festival Gifting" || requestType === "Event Return Gifts") {
          typeMetadata.occasionName = occasionName;
          typeMetadata.recipientType = recipientType;
        } else {
          typeMetadata.additionalDetails = additionalDetails;
        }

        const body: any = {
          title,
          category: primaryCategory,
          description,
          budgetMin: budgetMin ? parseFloat(budgetMin) : null,
          budgetMax: budgetMax ? parseFloat(budgetMax) : null,
          referenceImages,
          requestType,
          metadata: typeMetadata,
        };

        if (deadline) {
          body.deadline = new Date(deadline).toISOString();
        }

        const res = await fetch("/api/custom-requests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        const json = await res.json();
        if (!res.ok) {
          setError(json.error?.message || "Failed to submit custom request.");
          setIsSubmitting(false);
          return;
        }

        setSuccessResult({
          id: json.data.request.id,
          broadcastCount: json.data.broadcastCount,
        });
      } catch {
        setError("Failed to communicate with server.");
        setIsSubmitting(false);
      }
    });
  };

  // Render Success Screen
  if (successResult) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4 animate-in fade-in zoom-in-95 duration-300">
        <div className="bg-white/80 backdrop-blur-xl border border-emerald-100 rounded-3xl p-8 sm:p-12 text-center space-y-6 shadow-2xl shadow-emerald-500/10 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl -z-10" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -z-10" />
          
          <div className="w-20 h-20 bg-gradient-to-tr from-emerald-500 to-teal-400 text-white rounded-3xl flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/30 animate-bounce">
            <CheckCircle className="w-10 h-10 stroke-[2.5]" />
          </div>

          <div className="space-y-3">
            <span className="inline-block px-3.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-xs tracking-wide border border-emerald-200/60">
              Live Broadcast Active
            </span>
            <h1 className="text-3xl font-extrabold font-display text-gray-900 tracking-tight">
              Request Broadcasted Successfully!
            </h1>
            <p className="text-sm text-gray-600 max-w-md mx-auto leading-relaxed">
              Your request is live. Local verified artisans in your selected category will review your requirements and reach out via chat shortly.
            </p>
          </div>

          <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-150/80 max-w-sm mx-auto flex items-center justify-around text-xs text-slate-600">
            <div>
              <span className="block font-bold text-slate-900 text-base">{successResult.broadcastCount || "Verified"}</span>
              Artisans Notified
            </div>
            <div className="w-px h-8 bg-slate-200" />
            <div>
              <span className="block font-bold text-slate-900 text-base">30 Days</span>
              Request Expiry
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Button asChild variant="outline" className="rounded-xl px-6 py-5 border-gray-300 font-semibold hover:bg-gray-50">
              <Link href="/orders">View My Requests</Link>
            </Button>
            <Button asChild className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-xl px-8 py-5 font-semibold shadow-lg shadow-indigo-500/25">
              <Link href="/">Back to Discovery</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      
      {/* ── Top Header Bar ── */}
      <div className="space-y-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-indigo-600 transition-colors group"
        >
          <ChevronLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" /> Back Home
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
                <Sparkles className="w-5 h-5" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-gray-900 tracking-tight">
                Request a Custom Creation
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 pl-0 sm:pl-12">
              Broadcast your unique needs directly to verified artisans & local makers.
            </p>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-bold border border-indigo-150 self-start sm:self-center shrink-0">
            <Zap className="w-3.5 h-3.5 text-indigo-600" /> Phase 1 Broadcast
          </span>
        </div>
      </div>

      {/* ── Sleek Modern Stepper Bar ── */}
      <div className="bg-white/80 backdrop-blur-lg border border-gray-200/80 rounded-2xl p-5 shadow-sm">
        <div className="relative flex justify-between items-center">
          
          {/* Connector Line */}
          <div className="absolute left-6 right-6 top-4 h-0.5 bg-gray-200 -z-0">
            <div
              className="h-full bg-gradient-to-r from-indigo-600 to-purple-600 transition-all duration-300"
              style={{ width: `${((step - 1) / 4) * 100}%` }}
            />
          </div>

          {STEP_TITLES.map((s) => {
            const isCompleted = step > s.num;
            const isActive = step === s.num;

            return (
              <div
                key={s.num}
                onClick={() => isCompleted && setStep(s.num)}
                className={`relative z-10 flex flex-col items-center gap-2 group cursor-pointer ${
                  !isCompleted && !isActive ? "pointer-events-none" : ""
                }`}
              >
                {/* Step Circle Node */}
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-200 ${
                    isCompleted
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/20 scale-100"
                      : isActive
                      ? "bg-gradient-to-tr from-indigo-600 to-purple-600 text-white ring-4 ring-indigo-100 shadow-md shadow-indigo-500/25 scale-110"
                      : "bg-white text-gray-400 border-2 border-gray-200 group-hover:border-gray-300"
                  }`}
                >
                  {isCompleted ? <Check className="w-4 h-4 stroke-[3]" /> : s.num}
                </div>

                {/* Step Text Label */}
                <span
                  className={`text-[11px] font-bold tracking-tight transition-colors hidden sm:block ${
                    isActive
                      ? "text-indigo-600"
                      : isCompleted
                      ? "text-gray-700"
                      : "text-gray-400"
                  }`}
                >
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Error Banner ── */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-semibold flex items-center gap-2.5 animate-in fade-in duration-200 shadow-sm">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* ── Main Form Container ── */}
      <div className="bg-white/90 backdrop-blur-xl border border-gray-200/80 rounded-3xl p-6 sm:p-8 shadow-xl shadow-indigo-500/5 space-y-6">
        
        <div className="border-b border-gray-100 pb-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase tracking-wider font-extrabold text-indigo-600">
              Step {step} of 5
            </span>
            <h2 className="text-lg font-bold font-display text-gray-900">
              {STEP_TITLES[step - 1].title}
            </h2>
          </div>
          <span className="text-xs text-gray-400 font-medium">
            {step === 1 && "Select category model"}
            {step === 2 && "Required details"}
            {step === 3 && "Pricing estimates"}
            {step === 4 && "Fulfillment window"}
            {step === 5 && "Final customizations"}
          </span>
        </div>

        {/* STEP 1: Request Type */}
        {step === 1 && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {REQUEST_TYPES.map((type) => {
                const IconComponent = type.icon;
                const isSelected = requestType === type.id;

                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setRequestType(type.id)}
                    className={`text-left p-4 rounded-2xl border transition-all duration-200 relative flex flex-col justify-between group ${
                      isSelected
                        ? "border-indigo-600 bg-gradient-to-b from-indigo-50/70 via-purple-50/30 to-white ring-2 ring-indigo-500/20 shadow-md shadow-indigo-500/10"
                        : "border-gray-200 hover:border-gray-300 hover:bg-gray-50/60"
                    }`}
                  >
                    <div className="flex justify-between items-start w-full">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                          isSelected
                            ? "bg-gradient-to-tr from-indigo-600 to-purple-600 text-white shadow-sm"
                            : "bg-slate-100 text-slate-600 group-hover:bg-indigo-50 group-hover:text-indigo-600"
                        }`}
                      >
                        <IconComponent className="w-5 h-5" />
                      </div>
                      {isSelected ? (
                        <CheckCircle className="w-5 h-5 text-indigo-600 fill-indigo-50" />
                      ) : (
                        <span className="text-[10px] font-bold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                          {type.badge}
                        </span>
                      )}
                    </div>

                    <div className="mt-3 space-y-1">
                      <h4 className="font-bold text-xs sm:text-sm text-gray-900 group-hover:text-indigo-600 transition-colors">
                        {type.label}
                      </h4>
                      <p className="text-[11px] text-gray-500 leading-relaxed">
                        {type.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 2: Request Details */}
        {step === 2 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            
            {/* Category Tags */}
            <div className="space-y-2">
              <div className="flex justify-between items-baseline">
                <Label className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Select Product Categories
                </Label>
                <span className="text-[11px] text-gray-400">First selected is Primary</span>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {ALLOWED_CATEGORIES.map((cat) => {
                  const isSelected = selectedCategories.includes(cat);
                  const selectedIndex = selectedCategories.indexOf(cat);

                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleToggleCategory(cat)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-2 transition-all ${
                        isSelected
                          ? "bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-500/20 font-bold"
                          : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100"
                      }`}
                    >
                      {cat}
                      {isSelected && (
                        <span className="w-4 h-4 rounded-full bg-white/20 text-white flex items-center justify-center text-[10px] font-bold">
                          {selectedIndex + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Title */}
            <div className="space-y-1.5">
              <Label htmlFor="title" className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                Request Title <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="title"
                placeholder="e.g. 50 Custom hand-painted terracotta pots for wedding return gifts"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="rounded-xl border-gray-200 focus-visible:ring-indigo-500 h-11 text-xs"
              />
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-baseline">
                <Label htmlFor="desc" className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Detailed Description <span className="text-rose-500">*</span>
                </Label>
                <span className="text-[10px] text-gray-400">{description.length}/500</span>
              </div>
              <textarea
                id="desc"
                rows={4}
                maxLength={500}
                placeholder="Specify colors, dimensions, motifs, materials, packaging, and custom requests..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="flex w-full rounded-xl border border-gray-200 bg-background px-3.5 py-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 resize-none"
              />
            </div>

            {/* Reference URLs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="pinterest" className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Pinterest Board URL (Optional)
                </Label>
                <Input
                  id="pinterest"
                  placeholder="https://pinterest.com/pin/..."
                  value={pinterestLink}
                  onChange={(e) => setPinterestLink(e.target.value)}
                  className="rounded-xl border-gray-200 h-10 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="website" className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Website Reference (Optional)
                </Label>
                <Input
                  id="website"
                  placeholder="https://example.com/item"
                  value={websiteLink}
                  onChange={(e) => setWebsiteLink(e.target.value)}
                  className="rounded-xl border-gray-200 h-10 text-xs"
                />
              </div>
            </div>

            {/* Reference Upload (Images & Videos) */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Upload Reference Images / Videos (Max 3)
                </Label>
                <span className="text-[11px] text-gray-400 font-medium">
                  {referenceImages.length}/3 Uploaded
                </span>
              </div>

              {/* Upload Drop Zone / Button */}
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                <label className={`flex-1 flex items-center justify-center gap-2.5 p-3.5 border-2 border-dashed rounded-2xl cursor-pointer transition-all ${
                  referenceImages.length >= 3 || isUploadingMedia
                    ? "bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed"
                    : "bg-indigo-50/40 border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50/70"
                }`}>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    disabled={referenceImages.length >= 3 || isUploadingMedia}
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  {isUploadingMedia ? (
                    <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold">
                      <Loader2 className="w-4 h-4 animate-spin" /> Uploading media...
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-indigo-700 text-xs font-bold">
                      <Upload className="w-4 h-4 text-indigo-600" />
                      <span>Choose Image or Video to Upload</span>
                    </div>
                  )}
                </label>

                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowUrlInput(!showUrlInput)}
                  className="text-xs text-slate-600 hover:text-indigo-600 rounded-xl"
                >
                  {showUrlInput ? "Hide Link Input" : "+ Paste URL Instead"}
                </Button>
              </div>

              {/* Optional URL Paste Input */}
              {showUrlInput && (
                <div className="flex gap-2 pt-1">
                  <Input
                    placeholder="Paste image/video URL (https://...)"
                    value={newImage}
                    onChange={(e) => setNewImage(e.target.value)}
                    className="rounded-xl border-gray-200 text-xs flex-1"
                  />
                  <Button
                    type="button"
                    onClick={handleAddImage}
                    variant="outline"
                    disabled={referenceImages.length >= 3}
                    className="rounded-xl text-xs px-4"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add Link
                  </Button>
                </div>
              )}

              {/* Uploaded Media Thumbnails */}
              {referenceImages.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                  {referenceImages.map((mediaUrl, idx) => {
                    const isVideo = mediaUrl.match(/\.(mp4|mov|webm)$/i);
                    return (
                      <div key={idx} className="relative group rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 h-24 flex items-center justify-center shadow-xs">
                        {isVideo ? (
                          <div className="relative w-full h-full flex flex-col items-center justify-center bg-slate-900 text-white p-2">
                            <Video className="w-6 h-6 text-purple-400 mb-1" />
                            <span className="text-[10px] font-mono truncate max-w-full px-1">Video Attached</span>
                          </div>
                        ) : (
                          <img
                            src={mediaUrl}
                            alt={`Reference ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 hover:bg-rose-600 text-white flex items-center justify-center transition-colors shadow-sm"
                          title="Remove media"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: Quantity & Budget */}
        {step === 3 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            
            {/* Quantity */}
            <div className="space-y-1.5">
              <Label htmlFor="qty" className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                Total Required Quantity
              </Label>
              <Input
                id="qty"
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="rounded-xl border-gray-200 h-11 text-xs"
              />
            </div>

            {/* Budget Range */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="budgetMin" className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Min Budget (₹)
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-3 text-xs text-gray-400 font-bold">₹</span>
                  <Input
                    id="budgetMin"
                    type="number"
                    placeholder="1000"
                    value={budgetMin}
                    onChange={(e) => setBudgetMin(e.target.value)}
                    className="rounded-xl border-gray-200 pl-7 h-11 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="budgetMax" className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Max Budget (₹)
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-3 text-xs text-gray-400 font-bold">₹</span>
                  <Input
                    id="budgetMax"
                    type="number"
                    placeholder="5000"
                    value={budgetMax}
                    onChange={(e) => setBudgetMax(e.target.value)}
                    className="rounded-xl border-gray-200 pl-7 h-11 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Unit Budget (Corporate / Bulk) */}
            {(requestType === "Bulk Order" || requestType === "Corporate Gifts") && (
              <div className="space-y-1.5">
                <Label htmlFor="unitBudget" className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Budget Per Unit / Recipient (₹)
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-3 text-xs text-gray-400 font-bold">₹</span>
                  <Input
                    id="unitBudget"
                    type="number"
                    placeholder="500"
                    value={budgetPerUnit}
                    onChange={(e) => setBudgetPerUnit(e.target.value)}
                    className="rounded-xl border-gray-200 pl-7 h-11 text-xs"
                  />
                </div>
              </div>
            )}

            {/* Flexible Toggle */}
            <div className="flex items-center justify-between bg-slate-50 p-4 border border-slate-200 rounded-2xl">
              <div>
                <Label className="font-bold text-xs text-slate-900 block">Is budget flexible?</Label>
                <p className="text-[11px] text-slate-500 mt-0.5">Allow artisans to send custom proposals outside strict budget range.</p>
              </div>
              <input
                type="checkbox"
                checked={isBudgetFlexible}
                onChange={(e) => setIsBudgetFlexible(e.target.checked)}
                className="w-5 h-5 accent-indigo-600 rounded cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* STEP 4: Timeline */}
        {step === 4 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            
            {/* Required By Date */}
            <div className="space-y-1.5">
              <Label htmlFor="deadline" className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                Completion Deadline Date
              </Label>
              <Input
                id="deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="rounded-xl border-gray-200 h-11 text-xs"
              />
            </div>

            {/* Location */}
            <div className="space-y-1.5">
              <Label htmlFor="location" className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                Delivery Location (City, State) <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="location"
                placeholder="e.g. Mumbai, Maharashtra"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="rounded-xl border-gray-200 h-11 text-xs"
              />
            </div>

            {/* Urgent Request Toggle */}
            <div className="flex items-center justify-between bg-amber-50/60 p-4 border border-amber-200/80 rounded-2xl">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-600" />
                  <Label className="font-bold text-xs text-amber-900">Urgent Request?</Label>
                </div>
                <p className="text-[11px] text-amber-700">Flags priority tag to verified makers (delivery required within 7 days).</p>
              </div>
              <input
                type="checkbox"
                checked={isUrgent}
                onChange={(e) => setIsUrgent(e.target.checked)}
                className="w-5 h-5 accent-indigo-600 rounded cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* STEP 5: Preferences & Dynamic Details */}
        {step === 5 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            
            {/* Custom Product / Gift */}
            {(requestType === "Custom Handmade Product" || requestType === "Personalized Gift") && (
              <div className="space-y-4 border-b pb-5 border-gray-150">
                <h3 className="font-bold text-xs text-indigo-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-500" /> Product Specifications
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label htmlFor="material" className="text-xs text-gray-700">Material Preference</Label>
                    <Input
                      id="material"
                      placeholder="e.g. Teak Wood, Terracotta, Pure Brass"
                      value={material}
                      onChange={(e) => setMaterial(e.target.value)}
                      className="rounded-xl border-gray-200 text-xs h-10"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="dimensions" className="text-xs text-gray-700">Dimensions / Size</Label>
                    <Input
                      id="dimensions"
                      placeholder="e.g. 12x8 inches, Medium"
                      value={dimensions}
                      onChange={(e) => setDimensions(e.target.value)}
                      className="rounded-xl border-gray-200 text-xs h-10"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="personalization" className="text-xs text-gray-700">Personalization Type</Label>
                  <select
                    id="personalization"
                    value={personalizationType}
                    onChange={(e) => setPersonalizationType(e.target.value)}
                    className="flex h-10 w-full rounded-xl border border-gray-200 bg-background px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="None">None</option>
                    <option value="Name engraving">Name engraving</option>
                    <option value="Initials">Initials</option>
                    <option value="Custom message">Custom message</option>
                    <option value="Photo printing">Photo printing</option>
                  </select>
                </div>
              </div>
            )}

            {/* Corporate & Bulk */}
            {(requestType === "Bulk Order" || requestType === "Corporate Gifts" || requestType === "Custom Packaging & Branding") && (
              <div className="space-y-4 border-b pb-5 border-gray-150">
                <h3 className="font-bold text-xs text-indigo-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-indigo-500" /> Branding & Gifting Specs
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label htmlFor="company" className="text-xs text-gray-700">Company Name</Label>
                    <Input
                      id="company"
                      placeholder="e.g. Acme Inc."
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="rounded-xl border-gray-200 text-xs h-10"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="purpose" className="text-xs text-gray-700">Gifting Purpose</Label>
                    <select
                      id="purpose"
                      value={giftPurpose}
                      onChange={(e) => setGiftPurpose(e.target.value)}
                      className="flex h-10 w-full rounded-xl border border-gray-200 bg-background px-3 py-2 text-xs"
                    >
                      <option value="Employee Appreciation">Employee Appreciation</option>
                      <option value="Client Gifting">Client Gifting</option>
                      <option value="Onboarding Kits">Onboarding Kits</option>
                      <option value="Conference/Event">Conference/Event</option>
                      <option value="Festive Gifts">Festive Gifts</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Wedding Hampers */}
            {requestType === "Wedding Hampers" && (
              <div className="space-y-4 border-b pb-5 border-gray-150">
                <h3 className="font-bold text-xs text-indigo-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Gift className="w-4 h-4 text-indigo-500" /> Wedding Details
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label htmlFor="bride" className="text-xs text-gray-700">Bride's Name</Label>
                    <Input
                      id="bride"
                      placeholder="Bride name"
                      value={brideName}
                      onChange={(e) => setBrideName(e.target.value)}
                      className="rounded-xl border-gray-200 text-xs h-10"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="groom" className="text-xs text-gray-700">Groom's Name</Label>
                    <Input
                      id="groom"
                      placeholder="Groom name"
                      value={groomName}
                      onChange={(e) => setGroomName(e.target.value)}
                      className="rounded-xl border-gray-200 text-xs h-10"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Artisan Matching Preference */}
            <div className="space-y-2">
              <Label htmlFor="artisanPref" className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                Artisan Matching Preference
              </Label>
              <select
                id="artisanPref"
                value={artisanPreference}
                onChange={(e) => setArtisanPreference(e.target.value)}
                className="flex h-11 w-full rounded-xl border border-gray-200 bg-background px-3.5 py-2 text-xs font-medium focus:ring-2 focus:ring-indigo-500"
              >
                {ARTISAN_PREFERENCES.map((pref) => (
                  <option key={pref.value} value={pref.value}>
                    {pref.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* ── Action Navigation Footer ── */}
        <div className="flex justify-between items-center pt-6 border-t border-gray-100 gap-4">
          {step > 1 ? (
            <Button
              type="button"
              variant="outline"
              onClick={handlePrevStep}
              className="rounded-xl flex items-center gap-1.5 px-5 py-5 border-gray-300 font-semibold text-xs text-gray-700 hover:bg-gray-50"
            >
              <ChevronLeft className="w-4 h-4" /> Previous Step
            </Button>
          ) : (
            <div />
          )}

          {step < 5 ? (
            <Button
              type="button"
              onClick={handleNextStep}
              className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-xl flex items-center gap-2 px-7 py-5 font-semibold text-xs shadow-md shadow-indigo-500/20 ml-auto transition-all hover:shadow-lg"
            >
              Next Step <ChevronRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isPending || isSubmitting}
              className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-700 hover:to-pink-700 text-white rounded-xl flex items-center justify-center gap-2 px-8 py-5 font-bold text-xs shadow-lg shadow-indigo-500/25 w-full sm:w-auto ml-auto transition-all hover:scale-[1.01]"
            >
              {isPending || isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Broadcasting Request...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" /> Broadcast Custom Request
                </>
              )}
            </Button>
          )}
        </div>

      </div>
    </div>
  );
}
