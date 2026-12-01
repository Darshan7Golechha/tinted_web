"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X, Package, Calendar, MapPin, DollarSign, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";

interface BulkRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  productId: string;
  productTitle: string;
  minQuantity: number;
  isAuthenticated: boolean;
}

export default function BulkRequestModal({
  isOpen,
  onClose,
  productId,
  productTitle,
  minQuantity = 10,
  isAuthenticated,
}: BulkRequestModalProps) {
  const router = useRouter();

  const [quantity, setQuantity] = useState(minQuantity.toString());
  const [requiredDeliveryDate, setRequiredDeliveryDate] = useState("");
  const [customizationDetails, setCustomizationDetails] = useState("");
  const [targetBudget, setTargetBudget] = useState("");
  const [deliveryLocation, setDeliveryLocation] = useState("");
  const [additionalRequirements, setAdditionalRequirements] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthenticated) {
      router.push(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }

    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty < minQuantity) {
      alert(`Minimum quantity required for bulk requests is ${minQuantity} units.`);
      return;
    }

    if (!requiredDeliveryDate) {
      alert("Please select a required delivery date.");
      return;
    }

    if (!customizationDetails.trim()) {
      alert("Please specify customization or requirements details.");
      return;
    }

    if (!deliveryLocation.trim()) {
      alert("Please enter the delivery city/location.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch("/api/bulk-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          quantity: qty,
          requiredDeliveryDate,
          customizationDetails: customizationDetails.trim(),
          targetBudget: targetBudget ? parseFloat(targetBudget) : null,
          deliveryLocation: deliveryLocation.trim(),
          additionalRequirements: additionalRequirements.trim() || null,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        alert(json.error?.message || "Failed to submit bulk request.");
        return;
      }

      onClose();
      const chatId = json.data?.chatId;
      if (chatId) {
        router.push(`/chats?chatId=${chatId}`);
      } else {
        router.push("/chats");
      }
    } catch (err) {
      console.error(err);
      alert("An error occurred while submitting bulk request.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-white border border-indigo-100 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200 font-sans">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b pb-3 border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-sm">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-extrabold text-indigo-600 tracking-wider">Bulk Enquiry</span>
              <h3 className="text-base font-bold text-gray-900 leading-none">Get a Custom Quote</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1.5 rounded-full hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Product Banner */}
        <div className="bg-gradient-to-r from-indigo-50/80 to-purple-50/80 p-3 rounded-2xl border border-indigo-100 text-xs">
          <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider block">Selected Product</span>
          <p className="font-bold text-indigo-950 text-sm truncate mt-0.5">{productTitle}</p>
          <span className="text-[11px] text-indigo-800">Minimum Order Quantity: <strong>{minQuantity} units</strong></span>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          
          {/* Quantity & Delivery Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="bulkQty" className="font-bold text-gray-800 flex items-center gap-1">
                <Package className="w-3.5 h-3.5 text-indigo-600" /> Quantity <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="bulkQty"
                type="number"
                required
                min={minQuantity}
                placeholder={`e.g. ${minQuantity}`}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="h-10 text-xs rounded-xl border-gray-200"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bulkDelDate" className="font-bold text-gray-800 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-indigo-600" /> Required By <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="bulkDelDate"
                type="date"
                required
                value={requiredDeliveryDate}
                onChange={(e) => setRequiredDeliveryDate(e.target.value)}
                className="h-10 text-xs rounded-xl border-gray-200"
              />
            </div>
          </div>

          {/* Delivery Location & Target Budget */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="bulkLoc" className="font-bold text-gray-800 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-indigo-600" /> Delivery Location <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="bulkLoc"
                type="text"
                required
                placeholder="City, Pincode"
                value={deliveryLocation}
                onChange={(e) => setDeliveryLocation(e.target.value)}
                className="h-10 text-xs rounded-xl border-gray-200"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bulkBudget" className="font-bold text-gray-800 flex items-center gap-1">
                Target Budget (₹) <span className="text-gray-400 font-normal">(Optional)</span>
              </Label>
              <Input
                id="bulkBudget"
                type="number"
                placeholder="Total target budget"
                value={targetBudget}
                onChange={(e) => setTargetBudget(e.target.value)}
                className="h-10 text-xs rounded-xl border-gray-200"
              />
            </div>
          </div>

          {/* Customization Details */}
          <div className="space-y-1.5">
            <Label htmlFor="bulkCustom" className="font-bold text-gray-800">
              Customization & Specifications Required <span className="text-rose-500">*</span>
            </Label>
            <textarea
              id="bulkCustom"
              rows={3}
              required
              maxLength={2000}
              placeholder="Specify branding, logo printing, colors, dimensions, gift packaging, or custom requirements..."
              value={customizationDetails}
              onChange={(e) => setCustomizationDetails(e.target.value)}
              className="flex w-full rounded-xl border border-gray-200 bg-background px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 resize-none"
            />
          </div>

          {/* Additional Requirements */}
          <div className="space-y-1.5">
            <Label htmlFor="bulkAdd" className="font-bold text-gray-800">
              Additional Notes / Logistics Requirements <span className="text-gray-400 font-normal">(Optional)</span>
            </Label>
            <textarea
              id="bulkAdd"
              rows={2}
              maxLength={2000}
              placeholder="GST details, sample approval requirements, timeline constraints..."
              value={additionalRequirements}
              onChange={(e) => setAdditionalRequirements(e.target.value)}
              className="flex w-full rounded-xl border border-gray-200 bg-background px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 resize-none"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              size="sm"
              className="rounded-xl text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              size="sm"
              className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs px-5 shadow-sm flex items-center gap-1.5"
            >
              {isSubmitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" /> Submit & Start Chat
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
