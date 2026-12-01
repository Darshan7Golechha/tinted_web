"use client";

import { useState, useTransition } from "react";
import { completeCorporateOnboarding } from "./actions";
import { Loader2 } from "lucide-react";

interface Props {
  prefillCompanyName: string;
  contactPerson: string;
}

export default function CorporateOnboardingForm({
  prefillCompanyName,
  contactPerson,
}: Props) {
  const [isPending, startTransition] = useTransition();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAddress, setShowAddress] = useState(false);

  const isBusy = isPending || isSubmitting;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isBusy) return;
    setError(null);
    setIsSubmitting(true);
    const form = e.currentTarget;
    const fd = new FormData(form);

    startTransition(async () => {
      try {
        const result = await completeCorporateOnboarding({
          company_name: fd.get("company_name") as string,
          gst_number: fd.get("gst_number") as string,
          billing_address_line1: fd.get("billing_address_line1") as string,
          billing_address_line2: fd.get("billing_address_line2") as string,
          billing_city: fd.get("billing_city") as string,
          billing_state: fd.get("billing_state") as string,
          billing_pincode: fd.get("billing_pincode") as string,
        });
        if (result?.error) {
          setError(result.error);
          setIsSubmitting(false);
        }
      } catch {
        setError("Failed to save corporate details.");
        setIsSubmitting(false);
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-5"
    >
      {/* Company name */}
      <div>
        <label
          htmlFor="company_name"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Company name <span className="text-red-500">*</span>
        </label>
        <input
          id="company_name"
          name="company_name"
          type="text"
          required
          defaultValue={prefillCompanyName}
          maxLength={100}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm
                     focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="Acme Pvt. Ltd."
        />
      </div>

      {/* GST number */}
      <div>
        <label
          htmlFor="gst_number"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          GST number{" "}
          <span className="text-gray-400 font-normal">(optional)</span>
        </label>
        <input
          id="gst_number"
          name="gst_number"
          type="text"
          maxLength={15}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm uppercase
                     focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="22AAAAA0000A1Z5"
        />
        <p className="mt-1 text-xs text-gray-400">
          Required for GST-compliant invoices on your orders.
        </p>
      </div>

      {/* Billing address toggle */}
      <div>
        <button
          type="button"
          onClick={() => setShowAddress((v) => !v)}
          className="text-sm text-indigo-600 hover:underline"
        >
          {showAddress ? "− Remove billing address" : "+ Add billing address"}
        </button>
        <p className="text-xs text-gray-400 mt-0.5">
          Optional now — required when you place your first order.
        </p>
      </div>

      {showAddress && (
        <div className="space-y-3 pt-1">
          <input
            name="billing_address_line1"
            type="text"
            maxLength={200}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm
                       focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="Address line 1"
          />
          <input
            name="billing_address_line2"
            type="text"
            maxLength={200}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm
                       focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="Address line 2 (optional)"
          />
          <div className="grid grid-cols-3 gap-3">
            <input
              name="billing_city"
              type="text"
              maxLength={100}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm
                         focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="City"
            />
            <input
              name="billing_state"
              type="text"
              maxLength={100}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm
                         focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="State"
            />
            <input
              name="billing_pincode"
              type="text"
              maxLength={6}
              pattern="\d{6}"
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm
                         focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Pincode"
            />
          </div>
        </div>
      )}

      {error && (
        <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={isBusy}
        className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium
                   text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed
                   transition-colors flex items-center justify-center gap-2"
      >
        {isBusy ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" /> Saving…
          </>
        ) : (
          "Continue"
        )}
      </button>
    </form>
  );
}
