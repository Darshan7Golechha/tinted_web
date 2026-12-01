"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  IndianRupee, 
  Search, 
  Copy, 
  Check, 
  Calendar, 
  User, 
  Building,
  CheckCircle2,
  AlertCircle,
  History,
  ExternalLink,
  Loader2,
  Wallet,
  BadgeCheck,
  Building2,
  ArrowRight,
  Sparkles,
  Info,
  CheckCircle,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  Download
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
  const [activeTab, setActiveTab] = useState<"pending" | "all" | "audit">("pending");
  const [isPending, startTransition] = useTransition();

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Reset pagination on tab or search change
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, search]);

  // Copy to clipboard helper
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const handleCopy = (text: string, id: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch((err) => {
        console.warn("Failed to copy to clipboard:", err);
      });
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Selected seller for confirmation modal
  const [selectedSeller, setSelectedSeller] = useState<SellerBalance | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Compute key stats
  const totalOutstanding = balances
    .filter(b => b.pendingPayout > 0)
    .reduce((sum, b) => sum + b.pendingPayout, 0);

  const totalPaidOut = balances.reduce((sum, b) => sum + b.totalPaid, 0);
  const pendingCount = balances.filter(b => b.pendingPayout > 0).length;
  const kycSubmittedCount = balances.filter(b => b.bankIfsc !== "Not Submitted").length;
  const totalSellers = balances.length;

  // Filter lists based on search
  const filteredBalances = balances.filter(b => {
    const matchesSearch = 
      b.sellerName.toLowerCase().includes(search.toLowerCase()) ||
      b.storeName.toLowerCase().includes(search.toLowerCase());
    return matchesSearch;
  });

  const pendingBalances = filteredBalances.filter(b => b.pendingPayout > 0);
  
  const filteredLogs = logs.filter(log => {
    return (
      log.sellerName.toLowerCase().includes(search.toLowerCase()) ||
      log.description.toLowerCase().includes(search.toLowerCase())
    );
  });

  // Calculate current active items list and pagination slicing
  const activeItems = 
    activeTab === "pending" 
      ? pendingBalances 
      : activeTab === "all" 
      ? filteredBalances 
      : filteredLogs;

  const totalItems = activeItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedItems = activeItems.slice(startIndex, endIndex);

  // Export CSV Helper
  const handleExportCSV = () => {
    let csvContent = "";
    const filename = `payouts_${activeTab}_${new Date().toISOString().slice(0, 10)}.csv`;

    if (activeTab === "pending") {
      const headers = ["Sr No", "Artisan Name", "Store Name", "Gross Sales (INR)", "Already Paid (INR)", "Pending Payout (INR)", "Beneficiary Name", "Account Number", "IFSC Code"];
      const rows = pendingBalances.map((b, idx) => [
        idx + 1,
        `"${b.sellerName.replace(/"/g, '""')}"`,
        `"${b.storeName.replace(/"/g, '""')}"`,
        b.totalEarned.toFixed(2),
        b.totalPaid.toFixed(2),
        b.pendingPayout.toFixed(2),
        `"${b.bankAccountName.replace(/"/g, '""')}"`,
        `"${b.bankAccountNumber}"`,
        `"${b.bankIfsc}"`
      ]);
      csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    } else if (activeTab === "all") {
      const headers = ["Sr No", "Artisan Name", "Store Name", "Gross Earned (INR)", "Refunds (INR)", "Total Disbursed (INR)", "Current Outstanding (INR)", "KYC Bank Status"];
      const rows = filteredBalances.map((b, idx) => [
        idx + 1,
        `"${b.sellerName.replace(/"/g, '""')}"`,
        `"${b.storeName.replace(/"/g, '""')}"`,
        b.totalEarned.toFixed(2),
        b.totalRefunded.toFixed(2),
        b.totalPaid.toFixed(2),
        b.pendingPayout.toFixed(2),
        `"${b.bankIfsc !== "Not Submitted" ? "Verified" : "Pending KYC"}"`
      ]);
      csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    } else {
      const headers = ["Sr No", "Timestamp", "Recipient Artisan", "Description", "Disbursed Amount (INR)", "Status"];
      const rows = filteredLogs.map((l, idx) => [
        idx + 1,
        `"${new Date(l.createdAt).toLocaleString("en-IN")}"`,
        `"${l.sellerName.replace(/"/g, '""')}"`,
        `"${l.description.replace(/"/g, '""')}"`,
        l.amount.toFixed(2),
        "Disbursed"
      ]);
      csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    }

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const isBusy = isPending || isSubmitting;

  // Confirm disbursement
  const handleConfirmDisbursement = async () => {
    if (!selectedSeller || isSubmitting) return;
    setErrorMessage(null);
    setIsSubmitting(true);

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
          setIsSubmitting(false);
          return;
        }

        // Update local states cleanly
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
      } finally {
        setIsSubmitting(false);
      }
    });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-12">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-gray-900 font-display">Payout Operations</h1>
            <span className="bg-indigo-50 text-indigo-700 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-indigo-100 uppercase tracking-wider">
              Ledger Management
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">Review outstanding artisan balances, verify bank details, and execute manual bank payouts.</p>
        </div>
      </div>

      {/* KPI Overview Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Stat 1: Total Outstanding Payouts */}
        <div className="bg-white border rounded-2xl p-5 shadow-sm relative overflow-hidden group hover:border-amber-300 transition-all">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full -mr-8 -mt-8 pointer-events-none" />
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center border border-amber-150 shrink-0 shadow-sm">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Outstanding Payouts</p>
              <p className="text-2xl font-black text-gray-900 mt-0.5 tracking-tight">
                ₹{totalOutstanding.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                <p className="text-xs text-amber-700 font-semibold">{pendingCount} seller{pendingCount === 1 ? "" : "s"} awaiting payout</p>
              </div>
            </div>
          </div>
        </div>

        {/* Stat 2: Total Paid Out */}
        <div className="bg-white border rounded-2xl p-5 shadow-sm relative overflow-hidden group hover:border-emerald-300 transition-all">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full -mr-8 -mt-8 pointer-events-none" />
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center border border-emerald-150 shrink-0 shadow-sm">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Paid Out (All-Time)</p>
              <p className="text-2xl font-black text-gray-900 mt-0.5 tracking-tight">
                ₹{totalPaidOut.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                <BadgeCheck className="w-3.5 h-3.5 text-emerald-600" />
                <p className="text-xs text-emerald-700 font-semibold">Fully recorded in ledger</p>
              </div>
            </div>
          </div>
        </div>

        {/* Stat 3: Active Seller Accounts & KYC Verification */}
        <div className="bg-white border rounded-2xl p-5 shadow-sm relative overflow-hidden group hover:border-indigo-300 transition-all">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full -mr-8 -mt-8 pointer-events-none" />
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center border border-indigo-150 shrink-0 shadow-sm">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Bank Details Verified</p>
              <p className="text-2xl font-black text-gray-900 mt-0.5 tracking-tight">
                {kycSubmittedCount} <span className="text-sm font-semibold text-gray-400">/ {totalSellers} Sellers</span>
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <p className="text-xs text-indigo-700 font-semibold">Ready for direct bank transfers</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Tabbed Tables Card */}
      <div className="bg-white border rounded-2xl shadow-sm overflow-hidden">
        {/* Controls Bar */}
        <div className="p-5 border-b bg-gray-50/50 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
          {/* Navigation Tabs */}
          <div className="flex bg-gray-200/70 p-1 rounded-xl w-fit">
            <button
              onClick={() => setActiveTab("pending")}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-2 ${
                activeTab === "pending" 
                  ? "bg-white text-gray-900 shadow-sm" 
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <span>Pending Disbursals</span>
              <span className={`px-2 py-0.5 text-[10px] rounded-full font-bold ${
                activeTab === "pending" ? "bg-amber-100 text-amber-800" : "bg-gray-300/60 text-gray-700"
              }`}>
                {pendingBalances.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab("all")}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-2 ${
                activeTab === "all" 
                  ? "bg-white text-gray-900 shadow-sm" 
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <span>Seller Accounts Ledger</span>
              <span className={`px-2 py-0.5 text-[10px] rounded-full font-bold ${
                activeTab === "all" ? "bg-indigo-100 text-indigo-800" : "bg-gray-300/60 text-gray-700"
              }`}>
                {filteredBalances.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab("audit")}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-2 ${
                activeTab === "audit" 
                  ? "bg-white text-gray-900 shadow-sm" 
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <span>Disbursement Audit Log</span>
              <span className={`px-2 py-0.5 text-[10px] rounded-full font-bold ${
                activeTab === "audit" ? "bg-emerald-100 text-emerald-800" : "bg-gray-300/60 text-gray-700"
              }`}>
                {filteredLogs.length}
              </span>
            </button>
          </div>

          {/* Search Box & Export CSV */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search store or artisan..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs border rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <Button
              onClick={handleExportCSV}
              variant="outline"
              size="sm"
              className="rounded-xl border-gray-250 font-bold text-xs hover:bg-gray-100 text-gray-700 flex items-center gap-1.5 shrink-0 w-full sm:w-auto"
            >
              <Download className="w-3.5 h-3.5 text-indigo-600" />
              <span>Export CSV</span>
            </Button>
          </div>
        </div>

        {/* TAB 1: PENDING PAYOUTS TABLE */}
        {activeTab === "pending" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b bg-gray-50/80 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  <th className="px-4 py-3.5 text-center w-14">Sr No.</th>
                  <th className="px-6 py-3.5">Artisan / Store</th>
                  <th className="px-6 py-3.5 text-right">Gross Sales</th>
                  <th className="px-6 py-3.5 text-right">Already Paid</th>
                  <th className="px-6 py-3.5 text-right">Pending Payout</th>
                  <th className="px-6 py-3.5">Beneficiary Bank Account</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-16 text-gray-400">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <CheckCircle className="w-8 h-8 text-emerald-500/60" />
                        <p className="font-bold text-gray-800 text-sm">No Pending Payouts</p>
                        <p className="text-xs text-gray-400">All registered artisan payout balances are currently up to date.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  (paginatedItems as SellerBalance[]).map((item, idx) => {
                    const isKycSubmitted = item.bankIfsc !== "Not Submitted";
                    const srNo = startIndex + idx + 1;

                    return (
                      <tr key={item.sellerId} className="hover:bg-amber-50/30 transition-colors">
                        {/* Sr No. */}
                        <td className="px-4 py-4 text-center font-mono text-xs font-bold text-gray-400">
                          {srNo}
                        </td>

                        {/* Seller & Store */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-xs shrink-0">
                              {item.sellerName.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="font-bold text-gray-900">{item.sellerName}</div>
                              <div className="text-[10px] text-gray-500 font-medium flex items-center gap-1 mt-0.5">
                                <Building className="w-3 h-3 text-gray-400" />
                                {item.storeName}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Gross Sales */}
                        <td className="px-6 py-4 text-right font-medium text-gray-700">
                          ₹{item.totalEarned.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </td>

                        {/* Already Paid */}
                        <td className="px-6 py-4 text-right font-medium text-gray-400">
                          ₹{item.totalPaid.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </td>

                        {/* Pending Payout */}
                        <td className="px-6 py-4 text-right">
                          <span className="font-black text-sm text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200/80 inline-block font-mono">
                            ₹{item.pendingPayout.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                          </span>
                        </td>

                        {/* Bank Details */}
                        <td className="px-6 py-4">
                          {isKycSubmitted ? (
                            <div className="bg-gray-50 border rounded-xl p-2.5 max-w-xs space-y-1">
                              <div className="text-[11px] font-bold text-gray-900 truncate">
                                {item.bankAccountName}
                              </div>
                              <div className="flex items-center gap-3 text-[10px] text-gray-500 font-mono">
                                <span className="flex items-center gap-1 bg-white border px-1.5 py-0.5 rounded">
                                  A/C: <strong className="text-gray-900">{item.bankAccountNumber}</strong>
                                  <button
                                    onClick={() => handleCopy(item.bankAccountNumber, `${item.sellerId}-acc`)}
                                    className="ml-1 text-gray-400 hover:text-gray-700"
                                    title="Copy Account Number"
                                  >
                                    {copiedId === `${item.sellerId}-acc` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                                  </button>
                                </span>
                                <span className="flex items-center gap-1 bg-white border px-1.5 py-0.5 rounded">
                                  IFSC: <strong className="text-gray-900 uppercase">{item.bankIfsc}</strong>
                                  <button
                                    onClick={() => handleCopy(item.bankIfsc, `${item.sellerId}-ifsc`)}
                                    className="ml-1 text-gray-400 hover:text-gray-700"
                                    title="Copy IFSC Code"
                                  >
                                    {copiedId === `${item.sellerId}-ifsc` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                                  </button>
                                </span>
                              </div>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200 text-[10px] font-bold">
                              <AlertCircle className="w-3.5 h-3.5" /> No Bank Info Submitted
                            </span>
                          )}
                        </td>

                        {/* Action */}
                        <td className="px-6 py-4 text-right">
                          <Button
                            disabled={!isKycSubmitted}
                            onClick={() => setSelectedSeller(item)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-4 py-2 font-bold text-xs shadow-sm shadow-indigo-600/10 flex items-center gap-1.5 ml-auto"
                          >
                            <span>Process Payout</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 2: SELLER ACCOUNTS LEDGER TABLE */}
        {activeTab === "all" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b bg-gray-50/80 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  <th className="px-4 py-3.5 text-center w-14">Sr No.</th>
                  <th className="px-6 py-3.5">Artisan / Store</th>
                  <th className="px-6 py-3.5 text-right">Gross Earned</th>
                  <th className="px-6 py-3.5 text-right">Refunds</th>
                  <th className="px-6 py-3.5 text-right">Total Disbursed</th>
                  <th className="px-6 py-3.5 text-right">Current Outstanding</th>
                  <th className="px-6 py-3.5">KYC Bank Status</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-16 text-gray-400 font-medium">
                      No seller accounts match your search filters.
                    </td>
                  </tr>
                ) : (
                  (paginatedItems as SellerBalance[]).map((item, idx) => {
                    const hasPending = item.pendingPayout > 0;
                    const isKycSubmitted = item.bankIfsc !== "Not Submitted";
                    const srNo = startIndex + idx + 1;

                    return (
                      <tr key={item.sellerId} className="hover:bg-gray-50/60 transition-colors">
                        {/* Sr No. */}
                        <td className="px-4 py-4 text-center font-mono text-xs font-bold text-gray-400">
                          {srNo}
                        </td>

                        {/* Artisan & Store */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 flex items-center justify-center font-bold text-xs shrink-0">
                              {item.sellerName.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="font-bold text-gray-900">{item.sellerName}</div>
                              <div className="text-[10px] text-gray-500 font-medium">{item.storeName}</div>
                            </div>
                          </div>
                        </td>

                        {/* Gross Earned */}
                        <td className="px-6 py-4 text-right font-medium text-gray-900">
                          ₹{item.totalEarned.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </td>

                        {/* Refunds */}
                        <td className="px-6 py-4 text-right">
                          {item.totalRefunded > 0 ? (
                            <span className="text-red-600 font-medium">-₹{item.totalRefunded.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                          ) : (
                            <span className="text-gray-400 font-mono">₹0.00</span>
                          )}
                        </td>

                        {/* Total Disbursed */}
                        <td className="px-6 py-4 text-right font-medium text-emerald-700">
                          ₹{item.totalPaid.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </td>

                        {/* Current Outstanding */}
                        <td className="px-6 py-4 text-right">
                          <span className={`font-bold text-xs ${hasPending ? "text-amber-700" : "text-gray-400 font-normal"}`}>
                            ₹{item.pendingPayout.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                          </span>
                        </td>

                        {/* KYC Bank Status */}
                        <td className="px-6 py-4">
                          {isKycSubmitted ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <BadgeCheck className="w-3 h-3" /> Verified ({item.bankAccountName})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              <AlertCircle className="w-3 h-3" /> Pending KYC
                            </span>
                          )}
                        </td>

                        {/* Action */}
                        <td className="px-6 py-4 text-right">
                          {hasPending ? (
                            <Button
                              disabled={!isKycSubmitted}
                              onClick={() => setSelectedSeller(item)}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-3 py-1.5 text-xs font-bold shadow-sm"
                            >
                              Mark as Paid
                            </Button>
                          ) : (
                            <span className="inline-block px-3 py-1 bg-gray-100 text-gray-500 rounded-xl text-[10px] font-bold border border-gray-200">
                              Settled
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: DISBURSEMENT AUDIT LOG TABLE */}
        {activeTab === "audit" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b bg-gray-50/80 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  <th className="px-4 py-3.5 text-center w-14">Sr No.</th>
                  <th className="px-6 py-3.5">Timestamp</th>
                  <th className="px-6 py-3.5">Recipient Artisan</th>
                  <th className="px-6 py-3.5">Ledger Note / Description</th>
                  <th className="px-6 py-3.5 text-right">Disbursed Amount</th>
                  <th className="px-6 py-3.5 text-center">Ledger Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-16 text-gray-400">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <History className="w-8 h-8 text-gray-300" />
                        <p className="font-bold text-gray-700 text-sm">No Audit Logs Found</p>
                        <p className="text-xs text-gray-400">No payout disbursements have been logged yet.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  (paginatedItems as PayoutLog[]).map((log, idx) => {
                    const srNo = startIndex + idx + 1;

                    return (
                      <tr key={idx} className="hover:bg-gray-50/60 transition-colors">
                        {/* Sr No. */}
                        <td className="px-4 py-4 text-center font-mono text-xs font-bold text-gray-400">
                          {srNo}
                        </td>

                        {/* Timestamp */}
                        <td className="px-6 py-4 text-gray-500 font-mono text-[11px]">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-gray-400" />
                            <span>
                              {new Date(log.createdAt).toLocaleString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                                hour: "numeric",
                                minute: "2-digit"
                              })}
                            </span>
                          </div>
                        </td>

                        {/* Recipient Seller */}
                        <td className="px-6 py-4 font-bold text-gray-900">
                          {log.sellerName}
                        </td>

                        {/* Description */}
                        <td className="px-6 py-4 text-gray-600 font-medium">
                          {log.description}
                        </td>

                        {/* Amount */}
                        <td className="px-6 py-4 text-right font-mono font-bold text-red-600 text-sm">
                          -₹{log.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </td>

                        {/* Status */}
                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" /> Disbursed
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {totalItems > 0 && (
          <div className="px-6 py-4 border-t bg-gray-50/50 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-medium text-gray-500">
            <div>
              Showing <span className="font-bold text-gray-900">{startIndex + 1}</span> to{" "}
              <span className="font-bold text-gray-900">{Math.min(endIndex, totalItems)}</span> of{" "}
              <span className="font-bold text-gray-900">{totalItems}</span> entries
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                Page {currentPage} of {totalPages}
              </span>

              <div className="flex gap-1.5">
                <Button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  variant="outline"
                  size="sm"
                  className="rounded-xl font-bold text-xs h-8 px-3 border-gray-250 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4 mr-0.5" /> Previous
                </Button>
                <Button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  variant="outline"
                  size="sm"
                  className="rounded-xl font-bold text-xs h-8 px-3 border-gray-250 disabled:opacity-40"
                >
                  Next <ChevronRight className="w-4 h-4 ml-0.5" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Confirmation & Bank Details Modal */}
      {selectedSeller && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity" 
            onClick={() => { if (!isPending) setSelectedSeller(null); }}
          />

          {/* Modal Content */}
          <div className="bg-white border rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl z-10 animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="px-6 pt-6 pb-4 flex justify-between items-start border-b border-gray-100 bg-gray-50/50">
              <div>
                <h3 className="text-lg font-bold text-gray-900 font-display">Confirm Payout Disbursement</h3>
                <p className="text-xs text-gray-500 mt-0.5">Transfer funds to artisan bank account and record entry in ledger.</p>
              </div>
            </div>

            {errorMessage && (
              <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="p-6 space-y-5">
              {/* Payment Summary */}
              <div className="text-center p-4 bg-amber-50/50 border border-amber-200/80 rounded-2xl space-y-1">
                <p className="text-[10px] text-amber-700 font-bold uppercase tracking-widest">Disbursement Payout Amount</p>
                <p className="text-3xl font-black text-amber-800 font-mono">
                  ₹{selectedSeller.pendingPayout.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </p>
                <p className="text-xs text-gray-600 font-semibold mt-1">
                  Recipient: <span className="text-gray-900">{selectedSeller.sellerName}</span> ({selectedSeller.storeName})
                </p>
              </div>

              {/* Bank Transfer Details Box */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-gray-800 uppercase tracking-wider">Beneficiary Bank Account</p>
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-bold border border-emerald-200">
                    KYC Verified
                  </span>
                </div>
                
                <div className="space-y-2.5 bg-gray-50 border p-4 rounded-2xl text-xs font-mono">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500 font-sans text-xs">Beneficiary Name:</span>
                    <span className="text-gray-900 font-bold">{selectedSeller.bankAccountName}</span>
                  </div>
                  <div className="flex justify-between items-center border-t border-gray-200/60 pt-2">
                    <span className="text-gray-500 font-sans text-xs">Account Number:</span>
                    <div className="flex items-center gap-1.5 font-bold">
                      <span className="text-gray-900">{selectedSeller.bankAccountNumber}</span>
                      <button 
                        onClick={() => handleCopy(selectedSeller.bankAccountNumber, "modal-acc")}
                        className="text-indigo-600 hover:text-indigo-800 bg-white border border-indigo-100 p-1 rounded-md shadow-2xs"
                        title="Copy Account Number"
                      >
                        {copiedId === "modal-acc" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-between items-center border-t border-gray-200/60 pt-2">
                    <span className="text-gray-500 font-sans text-xs">IFSC Code:</span>
                    <div className="flex items-center gap-1.5 font-bold">
                      <span className="text-gray-900 uppercase">{selectedSeller.bankIfsc}</span>
                      <button 
                        onClick={() => handleCopy(selectedSeller.bankIfsc, "modal-ifsc")}
                        className="text-indigo-600 hover:text-indigo-800 bg-white border border-indigo-100 p-1 rounded-md shadow-2xs"
                        title="Copy IFSC Code"
                      >
                        {copiedId === "modal-ifsc" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>
                
                <div className="text-[11px] leading-relaxed bg-blue-50 text-blue-900 p-3 rounded-xl border border-blue-200/70 flex gap-2.5">
                  <Info className="w-4 h-4 shrink-0 text-blue-600 mt-0.5" />
                  <span>
                    <strong>Instructions:</strong> First execute the bank transfer (NEFT/IMPS) using the beneficiary details above. Once transferred, click <strong>&quot;Confirm Disbursement&quot;</strong> to record this payout in the ledger.
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-3 border-t">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setSelectedSeller(null)}
                  disabled={isBusy}
                  className="rounded-xl font-bold text-xs"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleConfirmDisbursement}
                  disabled={isBusy}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-5 font-bold text-xs shadow-md shadow-indigo-600/20 flex items-center gap-1.5"
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Recording Disbursement...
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
