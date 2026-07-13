"use client";

import { useState } from "react";
import { X, Loader2, Building2, MapPin } from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";

interface CorporateUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const INDUSTRIES = [
  "Technology & Software",
  "Finance & Banking",
  "Healthcare & Pharma",
  "Education",
  "Manufacturing",
  "Marketing & Advertising",
  "Retail & E-commerce",
  "Consulting",
  "Other"
];

export function CorporateUpgradeModal({
  isOpen,
  onClose,
  onSuccess,
}: CorporateUpgradeModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [companyName, setCompanyName] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [industry, setIndustry] = useState(INDUSTRIES[0]);
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [setDefaultBilling, setSetDefaultBilling] = useState(true);

  if (!isOpen) return null;

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (companyName.trim().length < 2 || companyName.trim().length > 200) {
      setError("Company Name must be between 2 and 200 characters.");
      return;
    }
    if (gstNumber && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gstNumber)) {
      setError("Invalid GSTIN format (e.g. 22AAAAA0000A1Z5).");
      return;
    }
    if (industry.trim().length < 2 || industry.trim().length > 100) {
      setError("Industry must be between 2 and 100 characters.");
      return;
    }

    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!addressLine1.trim()) {
      setError("Billing Address Line 1 is required.");
      return;
    }
    if (!city.trim()) {
      setError("City is required.");
      return;
    }
    if (!state.trim()) {
      setError("State is required.");
      return;
    }
    if (!/^\d{6}$/.test(pincode)) {
      setError("Pincode must be exactly 6 digits.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/corporate/upgrade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company_name: companyName,
          gst_number: gstNumber || undefined,
          industry,
          billing_address_line1: addressLine1,
          billing_address_line2: addressLine2 || undefined,
          billing_city: city,
          billing_state: state,
          billing_pincode: pincode,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to upgrade profile");
      }

      onSuccess();
    } catch (err: any) {
      setError(err.message || "An error occurred during upgrade.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden border animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-white px-6 pt-6 pb-4 flex items-start justify-between border-b border-gray-100">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-xl text-gray-900 tracking-tight">Business Details</h3>
              <p className="text-xs text-gray-500 mt-0.5">Please provide your business and billing information</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 p-1.5 rounded-full transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Steps indicator */}
        <div className="px-6 py-3 bg-gray-50 flex items-center justify-between border-b border-gray-100 text-xs font-medium text-gray-500">
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-600"></span>
            Step {step} of 2
          </span>
          <span className="font-semibold text-gray-700">{step === 1 ? "Company Details" : "Billing Address"}</span>
        </div>

        {/* Body & Form */}
        <div className="p-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-xs font-medium mb-4">
              {error}
            </div>
          )}

          {step === 1 ? (
            <form onSubmit={handleNext} className="space-y-4">
              <div>
                <Label htmlFor="companyName">Company Name <span className="text-red-500">*</span></Label>
                <Input
                  id="companyName"
                  required
                  placeholder="e.g. Acme Corporation"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="industry">Industry <span className="text-red-500">*</span></Label>
                <select
                  id="industry"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="mt-1 flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-605/20"
                >
                  {INDUSTRIES.map((ind) => (
                    <option key={ind} value={ind}>{ind}</option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="gstNumber">GSTIN <span className="text-gray-400 font-normal">(optional)</span></Label>
                <Input
                  id="gstNumber"
                  placeholder="e.g. 22AAAAA0000A1Z5"
                  value={gstNumber}
                  onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                  className="mt-1"
                />
              </div>

              <div className="flex justify-end pt-4 border-t">
                <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl">
                  Next Step
                </Button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="addressLine1">Address Line 1 <span className="text-red-500">*</span></Label>
                <Input
                  id="addressLine1"
                  required
                  placeholder="e.g. 123 Business Park"
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="addressLine2">Address Line 2 <span className="text-gray-400 font-normal">(optional)</span></Label>
                <Input
                  id="addressLine2"
                  placeholder="e.g. Phase 2, Sector 63"
                  value={addressLine2}
                  onChange={(e) => setAddressLine2(e.target.value)}
                  className="mt-1"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="city">City <span className="text-red-500">*</span></Label>
                  <Input
                    id="city"
                    required
                    placeholder="e.g. Noida"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="state">State <span className="text-red-500">*</span></Label>
                  <Input
                    id="state"
                    required
                    placeholder="e.g. Uttar Pradesh"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="pincode">Pincode <span className="text-red-500">*</span></Label>
                <Input
                  id="pincode"
                  required
                  maxLength={6}
                  placeholder="e.g. 201301"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  className="mt-1"
                />
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="setDefaultBilling"
                  checked={setDefaultBilling}
                  onChange={(e) => setSetDefaultBilling(e.target.checked)}
                  className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="setDefaultBilling" className="text-xs text-gray-650 cursor-pointer">
                  Set as default billing address
                </label>
              </div>

              <div className="flex justify-between pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep(1)}
                  className="rounded-xl font-semibold border-indigo-650 text-indigo-650"
                >
                  Back
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
                      Saving...
                    </>
                  ) : (
                    "Save & Continue"
                  )}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
