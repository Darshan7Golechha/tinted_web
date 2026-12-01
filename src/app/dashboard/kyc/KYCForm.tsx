"use client";

import { useState, useTransition, useRef } from "react";
import { submitKYC } from "./actions";
import { Loader2, ShieldCheck, FileText, Upload, CheckCircle2, X } from "lucide-react";
import Link from "next/link";

interface Props {
  rejectionReason?: string | null;
}

interface UploadedDocument {
  document_type: "id_proof" | "address_proof" | "gst_certificate" | "company_reg";
  file_url: string;
  file_name: string;
}

export default function KYCForm({ rejectionReason }: Props) {
  const [isPending, startTransition] = useTransition();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedDocType, setSelectedDocType] = useState<"id_proof" | "address_proof" | "gst_certificate">("id_proof");

  async function handleFileUpload(file: File) {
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

  function removeDocument(type: string) {
    setDocuments((prev) => prev.filter((d) => d.document_type !== type));
  }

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
          if (isSubmitting) return;
          setError(null);
          setIsSubmitting(true);
          const fd = new FormData(e.currentTarget);
          startTransition(async () => {
            try {
              const res = await submitKYC({
                pan:               (fd.get("pan") as string).trim(),
                bank_account_no:   (fd.get("bank_account_no") as string).trim(),
                bank_ifsc:         (fd.get("bank_ifsc") as string).trim(),
                bank_account_name: (fd.get("bank_account_name") as string).trim(),
                gst_number:        (fd.get("gst_number") as string).trim(),
                documents:         documents,
              });
              if (res?.error) {
                setError(res.error);
                setIsSubmitting(false);
              }
            } catch {
              setError("Failed to submit KYC details.");
              setIsSubmitting(false);
            }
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
                        onClick={() => removeDocument(docItem.type)}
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
                        fileInputRef.current?.click();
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
            ref={fileInputRef}
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileUpload(file);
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
            disabled={isPending || isSubmitting || !!uploadingDoc}
            className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-bold
                       hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed
                       transition-colors flex items-center justify-center gap-2 shadow-lg
                       shadow-indigo-100"
          >
            {isPending || isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Submitting...
              </>
            ) : (
              "Submit Details"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
