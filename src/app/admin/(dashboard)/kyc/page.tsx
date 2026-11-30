"use client";

import { useEffect, useState } from "react";
import { 
  FileCheck, 
  FileText, 
  Loader2, 
  AlertTriangle, 
  X, 
  Check, 
  Ban 
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";

interface Document {
  id: string;
  document_type: "id_proof" | "address_proof" | "gst_certificate" | "company_reg";
  file_url: string;
  file_name: string;
  status: "pending" | "approved" | "rejected";
}

interface KYCRequest {
  id: string;
  store_name: string;
  store_slug: string;
  kyc_status: string;
  created_at: string;
  legal_name: string;
  email: string;
  pan: string;
  bank_account_no: string;
  bank_ifsc: string;
  bank_name: string;
  documents: Document[];
}

export default function AdminKYCPage() {
  const [requests, setRequests] = useState<KYCRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Inspector drawer state
  const [selectedRequest, setSelectedRequest] = useState<KYCRequest | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  async function loadKYCQueue() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/kyc-queue");
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to load KYC queue.");
      }
      setRequests(json.data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadKYCQueue();
  }, []);

  const handleApprove = async (id: string) => {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/kyc/${id}/approve`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to approve KYC.");
      }
      // Reload queue and close
      setRequests((prev) => prev.filter((r) => r.id !== id));
      setSelectedRequest(null);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (id: string) => {
    if (!rejectReason.trim()) {
      alert("Please provide a reason for rejection.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/kyc/${id}/reject`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: rejectReason }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to reject KYC.");
      }
      // Reload queue and close
      setRequests((prev) => prev.filter((r) => r.id !== id));
      setSelectedRequest(null);
      setRejectMode(false);
      setRejectReason("");
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 relative">
      {/* Title */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 tracking-tight font-display">KYC Review Queue</h2>
        <p className="text-sm text-gray-500">Review business registrations, tax files, and approve/reject sellers.</p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Queue Table */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
            <p className="text-xs text-gray-400">Loading pending reviews...</p>
          </div>
        ) : requests.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50/70 border-b uppercase text-[10px] font-bold text-gray-400 tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Store Name</th>
                  <th className="px-6 py-3.5">Legal Business Name</th>
                  <th className="px-6 py-3.5">PAN Number</th>
                  <th className="px-6 py-3.5">Documents</th>
                  <th className="px-6 py-3.5">Submitted</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y text-gray-700 font-medium">
                {requests.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50/40">
                    <td className="px-6 py-4 font-bold text-gray-900">{r.store_name}</td>
                    <td className="px-6 py-4">{r.legal_name || "N/A"}</td>
                    <td className="px-6 py-4 font-mono text-gray-900">{r.pan || "N/A"}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1 text-indigo-650 bg-indigo-50 px-2 py-0.5 rounded-full text-[10px] border border-indigo-100/30">
                        {r.documents.length} files
                      </span>
                    </td>
                    <td className="px-6 py-4 font-mono text-[10px] text-gray-400" suppressHydrationWarning>
                      {new Date(r.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button
                        onClick={() => { setSelectedRequest(r); setRejectMode(false); }}
                        variant="outline"
                        size="sm"
                        className="rounded-xl font-bold border-indigo-200 text-indigo-600 hover:bg-indigo-50 text-xs"
                      >
                        Inspect Docs
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-24 text-gray-400 space-y-2">
            <FileCheck className="w-8 h-8 mx-auto text-gray-300" />
            <h4 className="font-bold text-gray-700">KYC Queue Clear!</h4>
            <p className="text-xs text-gray-400">There are no pending seller verification submissions.</p>
          </div>
        )}
      </div>

      {/* Inspect slide-over Drawer */}
      {selectedRequest && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex justify-end">
          <div className="absolute inset-0" onClick={() => setSelectedRequest(null)} />
          
          <div className="relative w-full max-w-lg bg-white h-full shadow-2xl flex flex-col p-6 space-y-6 animate-in slide-in-from-right duration-250 z-10 overflow-y-auto">
            {/* Header */}
            <div className="flex justify-between items-start border-b pb-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900">{selectedRequest.store_name}</h3>
                <p className="text-xs text-gray-400 mt-0.5">Seller ID: {selectedRequest.id}</p>
              </div>
              <button 
                onClick={() => setSelectedRequest(null)}
                className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 p-1.5 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Profile Info */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest border-b pb-1.5">Business & Legal Details</h4>
              <div className="grid grid-cols-2 gap-4 text-xs font-semibold text-gray-600">
                <div>
                  <p className="text-[10px] text-gray-400 uppercase">Legal Entity Name</p>
                  <p className="text-gray-900 mt-0.5">{selectedRequest.legal_name || "N/A"}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 uppercase">Contact Email</p>
                  <p className="text-gray-900 mt-0.5">{selectedRequest.email}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 uppercase">PAN Card Number</p>
                  <p className="text-gray-900 mt-0.5 font-mono">{selectedRequest.pan || "N/A"}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 uppercase">Bank Account Number</p>
                  <p className="text-gray-900 mt-0.5 font-mono">{selectedRequest.bank_account_no || "N/A"}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 uppercase">Bank IFSC Code</p>
                  <p className="text-gray-900 mt-0.5 font-mono">{selectedRequest.bank_ifsc || "N/A"}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 uppercase">Bank Name</p>
                  <p className="text-gray-900 mt-0.5">{selectedRequest.bank_name || "N/A"}</p>
                </div>
              </div>
            </div>

            {/* Documents */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest border-b pb-1.5">Uploaded Files</h4>
              {selectedRequest.documents.length > 0 ? (
                <div className="space-y-2">
                  {selectedRequest.documents.map((doc) => (
                    <a
                      key={doc.id}
                      href={doc.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-3 bg-gray-50 border border-gray-150 rounded-xl hover:bg-gray-100/75 transition-colors text-xs font-semibold text-gray-700"
                    >
                      <FileText className="w-5 h-5 text-indigo-500 shrink-0" />
                      <div className="min-w-0 flex-grow">
                        <p className="text-gray-900 truncate">{doc.file_name}</p>
                        <p className="text-[10px] text-gray-400 uppercase font-mono mt-0.5">{doc.document_type.replace("_", " ")}</p>
                      </div>
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-400 italic">No verification documents uploaded.</p>
              )}
            </div>

            {/* Action Bar */}
            <div className="pt-6 border-t mt-auto space-y-4">
              {rejectMode ? (
                <div className="space-y-3 bg-red-50/50 border border-red-100 p-4 rounded-xl">
                  <label htmlFor="reject-reason" className="block text-[10px] font-bold text-red-900 uppercase">Reason for Rejection</label>
                  <textarea
                    id="reject-reason"
                    rows={3}
                    placeholder="Enter reason for rejecting this KYC request (e.g. document blurry, invalid bank account details)..."
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    className="w-full text-xs font-semibold p-2.5 border rounded-xl bg-white focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/10 resize-none"
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      onClick={() => setRejectMode(false)}
                      variant="ghost"
                      size="sm"
                      className="text-xs text-gray-600 rounded-xl"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={() => handleReject(selectedRequest.id)}
                      disabled={submitting}
                      className="bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs"
                    >
                      {submitting ? "Rejecting..." : "Confirm Rejection"}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex gap-3 justify-end">
                  <Button
                    onClick={() => setRejectMode(true)}
                    variant="outline"
                    className="rounded-xl border-red-200 text-red-600 hover:bg-red-50 font-bold text-xs"
                  >
                    <Ban className="w-3.5 h-3.5 mr-1" /> Reject KYC
                  </Button>
                  <Button
                    onClick={() => handleApprove(selectedRequest.id)}
                    disabled={submitting}
                    className="bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold text-xs"
                  >
                    {submitting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <span className="flex items-center"><Check className="w-3.5 h-3.5 mr-1" /> Approve KYC</span>
                    )}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
