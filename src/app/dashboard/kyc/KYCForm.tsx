"use client";

import { useState, useTransition } from "react";
import { submitKYC } from "./actions";
import { Loader2, ShieldCheck } from "lucide-react";
import Link from "next/link";

interface Props {
  rejectionReason?: string | null;
}

export default function KYCForm({ rejectionReason }: Props) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="text-center">
        <div className="inline-flex p-3 bg-indigo-50 rounded-2xl mb-3">
          <ShieldCheck className="w-8 h-8 text-indigo-600" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900">Verify your identity</h1>
        <p className="text-gray-500 mt-1 text-sm">Required to receive payouts and publish products.</p>
      </div>

      {rejectionReason && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-red-800">Verification Rejected</h3>
          <p className="text-sm text-red-700 mt-1">
            Reason: {rejectionReason}
          </p>
          <p className="text-xs text-red-500 mt-2">
            Please review the details below and resubmit your documents.
          </p>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          const fd = new FormData(e.currentTarget);
          startTransition(async () => {
            const res = await submitKYC({
              pan:               (fd.get("pan") as string).trim(),
              bank_account_no:   (fd.get("bank_account_no") as string).trim(),
              bank_ifsc:         (fd.get("bank_ifsc") as string).trim(),
              bank_account_name: (fd.get("bank_account_name") as string).trim(),
              gst_number:        (fd.get("gst_number") as string).trim(),
            });
            if (res?.error) setError(res.error);
          });
        }}
        className="bg-white rounded-2xl border border-gray-200 p-8 space-y-5 shadow-sm"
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

        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <p className="text-xs text-amber-700">
            Your PAN and bank account details are encrypted before storage and
            are only used for payout processing and tax compliance.
          </p>
        </div>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
        )}

        <div className="flex gap-4 pt-2">
          <Link
            href="/dashboard"
            className="flex-1 py-3 text-center border border-gray-200 rounded-xl
                       text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isPending}
            className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-bold
                       hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed
                       transition-colors flex items-center justify-center gap-2 shadow-lg
                       shadow-indigo-100"
          >
            {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Submit Details"}
          </button>
        </div>
      </form>
    </div>
  );
}
