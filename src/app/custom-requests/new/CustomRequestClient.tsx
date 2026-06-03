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
  AlertTriangle,
  Plus,
  X,
  FileText
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { ALLOWED_CATEGORIES } from "@/domain/orders/entities/custom-request";

// Step 1: Request Types with Metadata
const REQUEST_TYPES = [
  { id: "Custom Handmade Product", label: "Custom Product", desc: "A bespoke item crafted from scratch.", icon: Sparkles },
  { id: "Personalized Gift", label: "Personalized Gift", desc: "Add names, engraving or styling to existing designs.", icon: Heart },
  { id: "Wedding Hampers", label: "Wedding Hampers", desc: "Themed sets for bridesmaids, welcome, or return gifts.", icon: Gift },
  { id: "Corporate Gifts", label: "Corporate Gifting", desc: "Logo-branded merchandise, onboarding, or client kits.", icon: Briefcase },
  { id: "Bulk Order", label: "Bulk Purchase", desc: "High volume orders of handmade and catalog items.", icon: Package },
  { id: "Festival Gifting", label: "Festival Gifting", desc: "Diwali, Christmas, Rakhi, or Eid celebrations.", icon: Star },
  { id: "Event Return Gifts", label: "Event Gifts", desc: "Anniversary, baby shower, or birthday giveaways.", icon: Calendar },
  { id: "Custom Packaging & Branding", label: "Branding & Packing", desc: "Custom boxes, tags, wrapping, and logo placement.", icon: Tag },
  { id: "Other", label: "Other Requests", desc: "Unique commissions or hybrid gifting requirements.", icon: HelpCircle },
];

const ARTISAN_PREFERENCES = [
  { value: "Let platform decide", label: "Let platform decide (Matches any suitable artisan)" },
  { value: "Only verified artisans", label: "Verified artisans only (KYC approved & active)" },
  { value: "Premium artisans only", label: "Premium artisans only (High ratings & verified)" },
  { value: "Local artisans only", label: "Local artisans only (Matches nearest to my state)" },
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
      setError("Maximum of 3 reference images allowed.");
      return;
    }
    setReferenceImages((prev) => [...prev, newImage.trim()]);
    setNewImage("");
  };

  const handleRemoveImage = (index: number) => {
    setReferenceImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleNextStep = () => {
    setError(null);
    if (step === 2) {
      if (!title.trim()) {
        setError("Request title is required.");
        return;
      }
      if (selectedCategories.length === 0) {
        setError("Please select at least one category tag.");
        return;
      }
      if (!description.trim()) {
        setError("Detailed description is required.");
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

  const handleSubmit = () => {
    setError(null);
    setSuccessResult(null);

    startTransition(async () => {
      try {
        // Enforce ordering: first selected category is primary, other categories in metadata
        const primaryCategory = selectedCategories[0] || ALLOWED_CATEGORIES[0];

        // Gather Step 5 Dynamic Details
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
          return;
        }

        setSuccessResult({
          id: json.data.request.id,
          broadcastCount: json.data.broadcastCount,
        });
      } catch {
        setError("Failed to communicate with server.");
      }
    });
  };

  if (successResult) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-6 animate-in fade-in zoom-in-95 duration-300">
        <div className="w-16 h-16 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
          <CheckCircle className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold font-display text-gray-900">Request Broadcasted Successfully!</h1>
          <p className="text-sm text-gray-500 max-w-sm mx-auto">
            Your request has been broadcasted to the artisans on the
            platform. Interested sellers will reach out to you shortly.
          </p>
        </div>
        <div className="flex gap-3 justify-center">
          <Button asChild variant="outline">
            <Link href="/orders">View Dashboard</Link>
          </Button>
          <Button asChild className="bg-indigo-600 hover:bg-indigo-700">
            <Link href="/">Back Home</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="flex items-center gap-2">
        <Link href="/" className="text-gray-500 hover:text-gray-900 transition-colors flex items-center gap-1 text-xs font-semibold">
          <ChevronLeft className="w-3.5 h-3.5" /> Back Home
        </Link>
      </div>

      <div>
        <h1 className="text-2xl font-bold font-display text-gray-900 flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-indigo-500" />
          Request a Custom Creation
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Complete the steps to broadcast your custom needs directly to local verified artisans.
        </p>
      </div>

      {/* Step Indicator */}
      <div className="flex justify-between items-center bg-gray-50 p-4 border rounded-2xl">
        {[1, 2, 3, 4, 5].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <span
              className={`w-6 h-6 flex items-center justify-center text-xs font-bold rounded-full border transition-colors ${
                step === s
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : step > s
                  ? "bg-indigo-50 text-indigo-600 border-indigo-200"
                  : "bg-white text-gray-400 border-gray-200"
              }`}
            >
              {s}
            </span>
            <span className="hidden sm:inline text-xxs font-bold uppercase tracking-wider text-gray-400">
              {s === 1 && "Type"}
              {s === 2 && "Details"}
              {s === 3 && "Budget"}
              {s === 4 && "Timeline"}
              {s === 5 && "Preferences"}
            </span>
          </div>
        ))}
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-start gap-2 animate-in fade-in duration-200">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white border rounded-2xl p-6 shadow-sm space-y-6">
        
        {/* STEP 1: Request Type */}
        {step === 1 && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <Label className="text-sm font-bold text-gray-700">What are you looking for?</Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {REQUEST_TYPES.map((type) => {
                const IconComponent = type.icon;
                const isSelected = requestType === type.id;

                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setRequestType(type.id)}
                    className={`text-left p-4 rounded-xl border flex gap-3 transition-all ${
                      isSelected
                        ? "border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-600"
                        : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                    }`}
                  >
                    <div
                      className={`p-2 rounded-lg shrink-0 ${
                        isSelected ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-gray-900 leading-normal">{type.label}</h4>
                      <p className="text-[10px] text-gray-500 mt-0.5 leading-normal">{type.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 2: Request Details */}
        {step === 2 && (
          <div className="space-y-5 animate-in fade-in duration-200">
            {/* Multi-Select Category Tags */}
            <div className="space-y-2">
              <Label className="text-sm font-bold text-gray-700">Categories Needed (Select all that apply)</Label>
              <p className="text-[10px] text-gray-400">Chronological selection: The first category you select will act as the primary category.</p>
              <div className="flex flex-wrap gap-2 pt-1">
                {ALLOWED_CATEGORIES.map((cat) => {
                  const isSelected = selectedCategories.includes(cat);
                  const selectedIndex = selectedCategories.indexOf(cat);

                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleToggleCategory(cat)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition-all ${
                        isSelected
                          ? "bg-indigo-50 border-indigo-500 text-indigo-700 font-bold"
                          : "bg-white border-gray-200 text-gray-650 hover:bg-gray-50"
                      }`}
                    >
                      {cat}
                      {isSelected && (
                        <span className="w-4 h-4 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[9px] font-bold">
                          {selectedIndex + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Title */}
            <div className="space-y-1">
              <Label htmlFor="title">Request Title</Label>
              <Input
                id="title"
                placeholder="e.g. Handmade corporate hampers, custom painted teacup, etc."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            {/* Description */}
            <div className="space-y-1">
              <Label htmlFor="desc">Detailed Description</Label>
              <textarea
                id="desc"
                rows={4}
                maxLength={500}
                placeholder="Describe the colors, styling, packaging, and specific instructions you prefer..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="flex w-full rounded-xl border border-input bg-background px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 resize-none"
              />
              <p className="text-[10px] text-gray-400 text-right">{description.length}/500</p>
            </div>

            {/* Reference URLs */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="pinterest">Pinterest Link (Optional)</Label>
                <Input
                  id="pinterest"
                  placeholder="https://pinterest.com/pin/..."
                  value={pinterestLink}
                  onChange={(e) => setPinterestLink(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="website">Website Reference (Optional)</Label>
                <Input
                  id="website"
                  placeholder="https://website-reference.com/..."
                  value={websiteLink}
                  onChange={(e) => setWebsiteLink(e.target.value)}
                />
              </div>
            </div>

            {/* Reference Images links */}
            <div className="space-y-2">
              <Label>Reference Images Links (Max 3)</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="https://image-url.com/image.jpg"
                  value={newImage}
                  onChange={(e) => setNewImage(e.target.value)}
                  className="flex-1"
                />
                <Button
                  type="button"
                  onClick={handleAddImage}
                  variant="outline"
                  disabled={referenceImages.length >= 3}
                >
                  Add Link
                </Button>
              </div>

              {referenceImages.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {referenceImages.map((img, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-gray-50 border p-2 rounded-lg text-xs">
                      <span className="font-mono text-gray-500 truncate max-w-[150px]">{img}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        className="text-red-500 hover:text-red-700 font-bold"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: Quantity & Budget */}
        {step === 3 && (
          <div className="space-y-5 animate-in fade-in duration-200">
            {/* Quantity */}
            <div className="space-y-1">
              <Label htmlFor="qty">Order Quantity</Label>
              <Input
                id="qty"
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </div>

            {/* Budget Range */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="budgetMin">Min Budget (₹)</Label>
                <Input
                  id="budgetMin"
                  type="number"
                  placeholder="1000"
                  value={budgetMin}
                  onChange={(e) => setBudgetMin(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="budgetMax">Max Budget (₹)</Label>
                <Input
                  id="budgetMax"
                  type="number"
                  placeholder="5000"
                  value={budgetMax}
                  onChange={(e) => setBudgetMax(e.target.value)}
                />
              </div>
            </div>

            {/* Unit Budget (Corporate & Bulk) */}
            {(requestType === "Bulk Order" || requestType === "Corporate Gifts") && (
              <div className="space-y-1">
                <Label htmlFor="unitBudget">Budget Per Recipient / Unit (₹)</Label>
                <Input
                  id="unitBudget"
                  type="number"
                  placeholder="500"
                  value={budgetPerUnit}
                  onChange={(e) => setBudgetPerUnit(e.target.value)}
                />
              </div>
            )}

            {/* Flexible Toggle */}
            <div className="flex items-center justify-between bg-gray-50 p-4 border rounded-xl">
              <div>
                <Label className="font-bold text-xs text-gray-800">Is budget flexible?</Label>
                <p className="text-[10px] text-gray-400 mt-0.5">Toggle yes if you can adapt based on artisan proposals.</p>
              </div>
              <input
                type="checkbox"
                checked={isBudgetFlexible}
                onChange={(e) => setIsBudgetFlexible(e.target.checked)}
                className="w-4 h-4 accent-indigo-600"
              />
            </div>
          </div>
        )}

        {/* STEP 4: Timeline */}
        {step === 4 && (
          <div className="space-y-5 animate-in fade-in duration-200">
            {/* Required By Date */}
            <div className="space-y-1">
              <Label htmlFor="deadline">Preferred Completion Deadline</Label>
              <Input
                id="deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>

            {/* Delivery Location */}
            <div className="space-y-1">
              <Label htmlFor="location">Delivery Location (City, State)</Label>
              <Input
                id="location"
                placeholder="e.g. Mumbai, Maharashtra"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            {/* Urgent Order */}
            <div className="flex items-center justify-between bg-gray-50 p-4 border rounded-xl">
              <div>
                <Label className="font-bold text-xs text-gray-800">Urgent Request?</Label>
                <p className="text-[10px] text-gray-400 mt-0.5">Flag this order as high priority (needed within 7 days).</p>
              </div>
              <input
                type="checkbox"
                checked={isUrgent}
                onChange={(e) => setIsUrgent(e.target.checked)}
                className="w-4 h-4 accent-indigo-600"
              />
            </div>
          </div>
        )}

        {/* STEP 5: Preferences & Dynamic Details */}
        {step === 5 && (
          <div className="space-y-5 animate-in fade-in duration-200">
            {/* Dynamic Segment: Custom Product */}
            {(requestType === "Custom Handmade Product" || requestType === "Personalized Gift") && (
              <div className="space-y-4 border-b pb-4 border-gray-100">
                <h3 className="font-bold text-xs text-gray-700 flex items-center gap-1.5 uppercase tracking-wider">
                  <Sparkles className="w-4 h-4 text-indigo-500" /> Product Details
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label htmlFor="material">Material Preference</Label>
                    <Input
                      id="material"
                      placeholder="e.g. Walnut Wood, Ceramic, Cotton"
                      value={material}
                      onChange={(e) => setMaterial(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="dimensions">Dimensions / Size</Label>
                    <Input
                      id="dimensions"
                      placeholder="e.g. 10x12 inches, Medium"
                      value={dimensions}
                      onChange={(e) => setDimensions(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="personalization">Personalization Needed</Label>
                  <select
                    id="personalization"
                    value={personalizationType}
                    onChange={(e) => setPersonalizationType(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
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

            {/* Dynamic Segment: Corporate Gifting & Bulk Orders */}
            {(requestType === "Bulk Order" || requestType === "Corporate Gifts" || requestType === "Custom Packaging & Branding") && (
              <div className="space-y-4 border-b pb-4 border-gray-100">
                <h3 className="font-bold text-xs text-gray-700 flex items-center gap-1.5 uppercase tracking-wider">
                  <Briefcase className="w-4 h-4 text-indigo-500" /> Gifting Details
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label htmlFor="company">Company Name</Label>
                    <Input
                      id="company"
                      placeholder="e.g. Acme Corp"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="purpose">Gift Purpose</Label>
                    <select
                      id="purpose"
                      value={giftPurpose}
                      onChange={(e) => setGiftPurpose(e.target.value)}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="Employee Appreciation">Employee Appreciation</option>
                      <option value="Client Gifting">Client Gifting</option>
                      <option value="Onboarding Kits">Onboarding Kits</option>
                      <option value="Conference/Event">Conference/Event</option>
                      <option value="Festive Gifts">Festive Gifts</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label htmlFor="packaging">Packaging Required</Label>
                    <select
                      id="packaging"
                      value={packagingType}
                      onChange={(e) => setPackagingType(e.target.value)}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="Standard">Standard Box</option>
                      <option value="Premium">Premium Box</option>
                      <option value="Custom">Custom Crafted Box</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between bg-gray-50 border p-3 rounded-lg mt-5">
                    <Label className="text-xs text-gray-700">Logo Printing Required?</Label>
                    <input
                      type="checkbox"
                      checked={brandingRequired}
                      onChange={(e) => setBrandingRequired(e.target.checked)}
                      className="w-4 h-4 accent-indigo-600"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Dynamic Segment: Wedding Hampers */}
            {requestType === "Wedding Hampers" && (
              <div className="space-y-4 border-b pb-4 border-gray-100">
                <h3 className="font-bold text-xs text-gray-700 flex items-center gap-1.5 uppercase tracking-wider">
                  <Gift className="w-4 h-4 text-indigo-500" /> Wedding Gifting Details
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label htmlFor="bride">Bride's Name</Label>
                    <Input
                      id="bride"
                      placeholder="e.g. Kiara"
                      value={brideName}
                      onChange={(e) => setBrideName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="groom">Groom's Name</Label>
                    <Input
                      id="groom"
                      placeholder="e.g. Sid"
                      value={groomName}
                      onChange={(e) => setGroomName(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="theme">Wedding / Hamper Theme</Label>
                  <select
                    id="theme"
                    value={weddingTheme}
                    onChange={(e) => setWeddingTheme(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="Traditional">Traditional Ethnic</option>
                    <option value="Luxury">Luxury Gold / Velvet</option>
                    <option value="Minimal">Minimal Pastel</option>
                    <option value="Rustic">Rustic Craft Paper</option>
                  </select>
                </div>
              </div>
            )}

            {/* Dynamic Segment: Festivals & Events */}
            {(requestType === "Festival Gifting" || requestType === "Event Return Gifts") && (
              <div className="space-y-4 border-b pb-4 border-gray-100">
                <h3 className="font-bold text-xs text-gray-700 flex items-center gap-1.5 uppercase tracking-wider">
                  <Calendar className="w-4 h-4 text-indigo-500" /> Event Details
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label htmlFor="eventOccasion">Occasion / Festival</Label>
                    <Input
                      id="eventOccasion"
                      placeholder="e.g. Diwali, Anniversary, Baby Shower"
                      value={occasionName}
                      onChange={(e) => setOccasionName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="recipient">Gifts Recipient Type</Label>
                    <select
                      id="recipient"
                      value={recipientType}
                      onChange={(e) => setRecipientType(e.target.value)}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="Friends & Family">Friends & Family</option>
                      <option value="Employees">Company Employees</option>
                      <option value="Clients">Premium Clients</option>
                      <option value="Wedding Guests">Wedding Guests</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Dynamic Segment: Other */}
            {requestType === "Other" && (
              <div className="space-y-2 border-b pb-4 border-gray-100">
                <Label htmlFor="addDetails">Additional Custom Details</Label>
                <textarea
                  id="addDetails"
                  rows={3}
                  placeholder="Enter any other requirements, custom materials, or special notes..."
                  value={additionalDetails}
                  onChange={(e) => setAdditionalDetails(e.target.value)}
                  className="flex w-full rounded-xl border border-input bg-background px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 resize-none"
                />
              </div>
            )}

            {/* Artisan Preference (All types) */}
            <div className="space-y-1">
              <Label htmlFor="artisanPref">Artisan Preference</Label>
              <select
                id="artisanPref"
                value={artisanPreference}
                onChange={(e) => setArtisanPreference(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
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

        {/* Action Controls */}
        <div className="flex justify-between items-center pt-4 border-t border-gray-100 gap-4">
          {step > 1 ? (
            <Button
              type="button"
              variant="outline"
              onClick={handlePrevStep}
              className="rounded-xl flex items-center gap-1.5 px-5 py-5 border-gray-300"
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </Button>
          ) : (
            <div />
          )}

          {step < 5 ? (
            <Button
              type="button"
              onClick={handleNextStep}
              className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl flex items-center gap-1.5 px-5 py-5 shadow-sm ml-auto"
            >
              Next <ChevronRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isPending}
              className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl flex items-center justify-center gap-2 px-8 py-5 shadow-lg w-full sm:w-auto ml-auto"
            >
              {isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Broadcasting...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" /> Broadcast Request
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
