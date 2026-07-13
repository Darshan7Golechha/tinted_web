"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { 
  IndianRupee, 
  Search, 
  Copy, 
  Check, 
  Calendar, 
  User, 
  Building,
  CheckCircle,
  AlertCircle,
  History,
  ArrowUpRight,
  ExternalLink,
  Loader2
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";

interface SellerBalance {
  sellerId: string;
  storeName: string;
  sellerName: string;
  totalEarned: number;
  totalRefunded: number;
  totalPaid: number;
  pendingPayout: number;
  bankIfsc: string;
  bankAccountName: string;
  bankAccountNumber: string;
}

interface PayoutLog {
  createdAt: Date;
  amount: number;
  description: string;
  sellerName: string;
}

interface Props {
  initialBalances: SellerBalance[];
  recentLogs: PayoutLog[];
}

export default function PayoutsClient({ initialBalances, recentLogs }: Props) {
  const router = useRouter();
  const [balances, setBalances] = useState<SellerBalance[]>(initialBalances);
  const [logs, setLogs] = useState<PayoutLog[]>(recentLogs);
  const [search, setSearch] = useState("");
  const [filterTab, setFilterTab] = useState<"all" | "pending" | "paid">("all");
  const [isPending, startTransition] = useTransition();

  // Copy to clipboard helper
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Selected seller for confirmation modal
  const [selectedSeller, setSelectedSeller] = useState<SellerBalance | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Stats
  const totalOutstanding = balances
    .filter(b => b.pendingPayout > 0)
    .reduce((sum, b) => sum + b.pendingPayout, 0);

  const totalPaidOut = balances.reduce((sum, b) => sum + b.totalPaid, 0);
  
  const pendingCount = balances.filter(b => b.pendingPayout > 0).length;

  // Filter list
  const filteredBalances = balances.filter(b => {
    const matchesSearch = 
      b.sellerName.toLowerCase().includes(search.toLowerCase()) ||
      b.storeName.toLowerCase().includes(search.toLowerCase());
    
    if (filterTab === "pending") {
      return matchesSearch && b.pendingPayout > 0;
    }
    if (filterTab === "paid") {
      return matchesSearch && b.pendingPayout <= 0;
    }
    return matchesSearch;
  });

  // Confirm disbursement
  const handleConfirmDisbursement = async () => {
    if (!selectedSeller) return;
    setErrorMessage(null);

    startTransition(async () => {
      try {
        const res = await fetch("/api/admin/payouts/disburse", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sellerId: selectedSeller.sellerId,
            amountPaise: Math.round(selectedSeller.pendingPayout * 100),
          }),
        });

        const json = await res.json();
        if (!res.ok) {
          setErrorMessage(json.error?.message || "Failed to disburse payout.");
          return;
        }

        // Update local states to prevent needing page reload
        setBalances(prev => 
          prev.map(b => b.sellerId === selectedSeller.sellerId 
            ? { 
                ...b, 
                totalPaid: b.totalPaid + selectedSeller.pendingPayout, 
                pendingPayout: 0 
              } 
            : b
          )
        );

        // Add to recent logs
        const newLog: PayoutLog = {
          createdAt: new Date(),
          amount: selectedSeller.pendingPayout,
          description: `Manual payout of ₹${selectedSeller.pendingPayout.toFixed(2)} disbursed`,
          sellerName: selectedSeller.sellerName
        };
        setLogs(prev => [newLog, ...prev]);

        setSelectedSeller(null);
        router.refresh();
      } catch (err) {
        setErrorMessage("An unexpected error occurred.");
      }
    });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 font-display">Payout Operations</h1>
          <p className="text-xs text-gray-500 mt-1">Manage outstanding balances, review bank details, and log manual payments.</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card 1: Outstanding Payouts */}
        <div className="bg-white border rounded-2xl p-6 shadow-sm flex items-center gap-5">
          <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center border border-amber-100 shrink-0">
            <IndianRupee className="w-6 h-6 text-amber-600" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Outstanding Payouts</p>
            <p className="text-2xl font-black text-gray-950 mt-1">₹{totalOutstanding.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</p>
            <p className="text-[10px] text-amber-600 font-bold mt-1">{pendingCount} sellers waiting</p>
          </div>
        </div>

        {/* Card 2: Total Paid Out */}
        <div className="bg-white border rounded-2xl p-6 shadow-sm flex items-center gap-5">
          <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center border border-green-100 shrink-0">
            <CheckCircle className="w-6 h-6 text-green-600" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Paid Out (All-Time)</p>
            <p className="text-2xl font-black text-gray-950 mt-1">₹{totalPaidOut.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</p>
            <p className="text-[10px] text-green-600 font-bold mt-1">Fully recorded in ledger</p>
          </div>
        </div>

        {/* Card 3: Platforms Fee Collected */}
        <div className="bg-white border rounded-2xl p-6 shadow-sm flex items-center gap-5">
          <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center border border-indigo-100 shrink-0">
            <ArrowUpRight className="w-6 h-6 text-indigo-600" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Marketplace Rate</p>
            <p className="text-2xl font-black text-gray-950 mt-1">1.0% Commission</p>
            <p className="text-[10px] text-indigo-600 font-bold mt-1">Deducted before seller balance credit</p>
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white border rounded-2xl shadow-sm overflow-hidden">
        {/* Controls */}
        <div className="p-6 border-b bg-gray-50/50 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
          {/* Filters */}
          <div className="flex bg-gray-100 p-1 rounded-xl w-fit">
            <button
              onClick={() => setFilterTab("all")}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${filterTab === "all" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"}`}
            >
              All Sellers
            </button>
            <button
              onClick={() => setFilterTab("pending")}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${filterTab === "pending" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"}`}
            >
              Pending Payout ({pendingCount})
            </button>
            <button
              onClick={() => setFilterTab("paid")}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${filterTab === "paid" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"}`}
            >
              Settled
            </button>
          </div>

          {/* Search */}
          <div className="relative max-w-sm w-full">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search store or seller name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs border rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b bg-gray-50 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                <th className="px-6 py-4">Seller / Store</th>
                <th className="px-6 py-4">Earning Overview</th>
                <th className="px-6 py-4">Outstanding Payout</th>
                <th className="px-6 py-4">Bank Transfer Details</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-150 text-xs">
              {filteredBalances.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-gray-400 font-semibold">
                    No sellers found matching the filters.
                  </td>
                </tr>
              ) : (
                filteredBalances.map((item) => {
                  const hasPending = item.pendingPayout > 0;
                  const isKycSubmitted = item.bankIfsc !== "Not Submitted";

                  return (
                    <tr key={item.sellerId} className="hover:bg-gray-50/50 transition-colors">
                      {/* Name & Store */}
                      <td className="px-6 py-4">
                        <div className="font-bold text-gray-950 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-gray-400" />
                          {item.sellerName}
                        </div>
                        <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mt-1 flex items-center gap-1">
                          <Building className="w-3 h-3 text-gray-400" />
                          {item.storeName}
                        </div>
                      </td>

                      {/* Earning stats */}
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <p className="text-gray-500">Gross: <span className="font-bold text-gray-900">₹{item.totalEarned.toFixed(2)}</span></p>
                          {item.totalRefunded > 0 && (
                            <p className="text-red-600 font-medium">Refunds: -₹{item.totalRefunded.toFixed(2)}</p>
                          )}
                          <p className="text-gray-400 text-[10px]">Paid: ₹{item.totalPaid.toFixed(2)}</p>
                        </div>
                      </td>

                      {/* Pending Payout Status */}
                      <td className="px-6 py-4">
                        <div className="space-y-2">
                          <p className={`font-extrabold text-sm ${hasPending ? "text-amber-600" : "text-gray-900"}`}>
                            ₹{item.pendingPayout.toFixed(2)}
                          </p>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border uppercase tracking-wider ${
                            hasPending 
                              ? "bg-amber-50 text-amber-700 border-amber-200" 
                              : "bg-green-50 text-green-700 border-green-200"
                          }`}>
                            {hasPending ? "Pending Payout" : "Settled / Paid"}
                          </span>
                        </div>
                      </td>

                      {/* Bank Details */}
                      <td className="px-6 py-4">
                        {isKycSubmitted ? (
                          <div className="space-y-1 text-[11px] bg-gray-50 border p-2.5 rounded-xl max-w-xs font-mono">
                            <div className="flex justify-between items-center gap-2">
                              <span className="text-gray-400">Name:</span>
                              <span className="text-gray-950 font-bold truncate max-w-[120px]">{item.bankAccountName}</span>
                            </div>
                            <div className="flex justify-between items-center gap-2">
                              <span className="text-gray-400">A/C:</span>
                              <div className="flex items-center gap-1 select-all font-semibold">
                                <span className="text-gray-950">{item.bankAccountNumber}</span>
                                <button 
                                  onClick={() => handleCopy(item.bankAccountNumber, `${item.sellerId}-acc`)}
                                  className="text-gray-400 hover:text-gray-700 p-0.5"
                                  title="Copy account number"
                                >
                                  {copiedId === `${item.sellerId}-acc` ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                                </button>
                              </div>
                            </div>
                            <div className="flex justify-between items-center gap-2">
                              <span className="text-gray-400">IFSC:</span>
                              <div className="flex items-center gap-1 select-all font-semibold">
                                <span className="text-gray-950 uppercase">{item.bankIfsc}</span>
                                <button 
                                  onClick={() => handleCopy(item.bankIfsc, `${item.sellerId}-ifsc`)}
                                  className="text-gray-400 hover:text-gray-700 p-0.5"
                                  title="Copy IFSC"
                                >
                                  {copiedId === `${item.sellerId}-ifsc` ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <span className="text-red-500 italic font-semibold">No bank account submitted</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-right">
                        <Button
                          disabled={!hasPending || !isKycSubmitted}
                          onClick={() => setSelectedSeller(item)}
                          className={`rounded-xl px-4 py-2 font-bold text-xs shadow-sm transition-all ${
                            hasPending && isKycSubmitted
                              ? "bg-indigo-600 hover:bg-indigo-700 text-white"
                              : "bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed"
                          }`}
                        >
                          Mark as Paid
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payout History / Logs */}
      <div className="bg-white border rounded-2xl shadow-sm p-6 space-y-4">
        <h2 className="text-base font-bold text-gray-900 font-display flex items-center gap-2">
          <History className="w-4.5 h-4.5 text-indigo-500" />
          Recent Payout Disbursements (Audit Log)
        </h2>
        
        <div className="divide-y divide-gray-150 max-h-80 overflow-y-auto pr-1">
          {logs.length === 0 ? (
            <p className="text-xs text-gray-400 font-semibold text-center py-6">No payout disbursements recorded in the ledger yet.</p>
          ) : (
            logs.map((log, idx) => (
              <div key={idx} className="py-3 flex justify-between items-center gap-4 text-xs font-semibold">
                <div className="space-y-1">
                  <p className="text-gray-950">{log.description}</p>
                  <p className="text-[10px] text-gray-400 flex items-center gap-1.5">
                    <Calendar className="w-3 h-3" />
                    {new Date(log.createdAt).toLocaleString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "numeric",
                      minute: "2-digit"
                    })}
                    <span>·</span>
                    <span>Artisan: {log.sellerName}</span>
                  </p>
                </div>
                <span className="font-extrabold text-red-600 font-mono text-sm shrink-0">
                  -₹{log.amount.toFixed(2)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      {selectedSeller && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity" 
            onClick={() => { if (!isPending) setSelectedSeller(null); }}
          />

          {/* Dialog content */}
          <div className="bg-white border rounded-3xl max-w-md w-full overflow-hidden shadow-2xl z-10 animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="px-6 pt-6 pb-4 flex justify-between items-start border-b border-gray-50 bg-gray-50/50">
              <div>
                <h3 className="text-lg font-bold text-gray-900 font-display">Confirm Payout</h3>
                <p className="text-xs text-gray-500 mt-1">Record a manual transfer in the general ledger.</p>
              </div>
            </div>

            {errorMessage && (
              <div className="mx-6 mt-4 p-3.5 bg-red-50 border border-red-100 text-red-700 rounded-2xl text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="p-6 space-y-5">
              {/* Payment Summary */}
              <div className="text-center p-4 bg-gray-50 rounded-2xl border border-gray-150 space-y-1">
                <p className="text-xxs text-gray-400 font-bold uppercase tracking-widest">Payout Amount</p>
                <p className="text-3xl font-black text-indigo-600">₹{selectedSeller.pendingPayout.toFixed(2)}</p>
                <p className="text-xs text-gray-500 mt-1 font-semibold">To: {selectedSeller.sellerName} ({selectedSeller.storeName})</p>
              </div>

              {/* Bank details instruction */}
              <div className="space-y-3">
                <p className="text-xs font-bold text-gray-700 uppercase tracking-wider">Transfer bank details</p>
                
                <div className="space-y-2 bg-gray-50/80 border p-4 rounded-2xl text-xs font-mono">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400 font-sans">Beneficiary Name:</span>
                    <span className="text-gray-900 font-bold">{selectedSeller.bankAccountName}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400 font-sans">Account Number:</span>
                    <div className="flex items-center gap-1.5 font-bold">
                      <span className="text-gray-900">{selectedSeller.bankAccountNumber}</span>
                      <button 
                        onClick={() => handleCopy(selectedSeller.bankAccountNumber, "modal-acc")}
                        className="text-gray-400 hover:text-gray-700 p-0.5"
                      >
                        {copiedId === "modal-acc" ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400 font-sans">IFSC Code:</span>
                    <div className="flex items-center gap-1.5 font-bold">
                      <span className="text-gray-900 uppercase">{selectedSeller.bankIfsc}</span>
                      <button 
                        onClick={() => handleCopy(selectedSeller.bankIfsc, "modal-ifsc")}
                        className="text-gray-400 hover:text-gray-700 p-0.5"
                      >
                        {copiedId === "modal-ifsc" ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>
                
                <p className="text-[10px] text-gray-400 leading-normal bg-amber-50 text-amber-800 p-3 rounded-xl border border-amber-100 flex gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                  <span>
                    <strong>Important:</strong> First execute this transfer inside your bank portal (IMPS/NEFT) using the details above. Then click &quot;Confirm Disbursement&quot; below to record it.
                  </span>
                </p>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-3 border-t">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setSelectedSeller(null)}
                  disabled={isPending}
                  className="rounded-xl font-bold text-xs"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleConfirmDisbursement}
                  disabled={isPending}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-5 font-bold text-xs shadow-md shadow-indigo-600/10 flex items-center gap-1.5"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Recording...
                    </>
                  ) : (
                    "Confirm Disbursement"
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
