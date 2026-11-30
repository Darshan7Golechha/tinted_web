"use client";

import { useEffect, useState } from "react";
import { 
  History, 
  Search, 
  Loader2, 
  AlertTriangle 
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";

interface AuditLog {
  id: string;
  action: string;
  target_type: string;
  target_id: string;
  notes: string;
  created_at: string;
  admin_name: string;
  admin_email: string;
}

export default function AdminAuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [action, setAction] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  async function loadAuditLogs() {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "15",
        action,
      });

      const res = await fetch(`/api/admin/audit-log?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to load audit logs.");
      }
      setLogs(json.data || []);
      setTotalPages(json.meta?.total_pages || 1);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAuditLogs();
  }, [page, action]);

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 tracking-tight font-display">Admin Audit Trail</h2>
        <p className="text-sm text-gray-500">Immutable ledger recording all administrative decisions and user status changes.</p>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border shadow-sm flex items-center justify-between">
        <div className="flex gap-3 items-center">
          <History className="w-5 h-5 text-gray-400" />
          <span className="text-xs font-bold text-gray-700">Filter Activity logs</span>
        </div>

        <select
          value={action}
          onChange={(e) => { setAction(e.target.value); setPage(1); }}
          className="border rounded-xl px-3 py-2 text-xs font-semibold bg-white text-gray-700"
        >
          <option value="">All Actions</option>
          <option value="user_suspended">Suspensions</option>
          <option value="user_unsuspended">Unsuspensions</option>
          <option value="kyc_approved">KYC Approvals</option>
          <option value="kyc_rejected">KYC Rejections</option>
          <option value="review_approved">Review Approvals</option>
          <option value="review_removed">Review Removals</option>
          <option value="admin_deactivated">Admin Deactivations</option>
        </select>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Audit Logs Table */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
            <p className="text-xs text-gray-400">Loading audit history...</p>
          </div>
        ) : logs.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50/70 border-b uppercase text-[10px] font-bold text-gray-400 tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Admin Email</th>
                  <th className="px-6 py-3.5">Action</th>
                  <th className="px-6 py-3.5">Target</th>
                  <th className="px-6 py-3.5">Audit Notes</th>
                  <th className="px-6 py-3.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y text-gray-700 font-medium">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50/40">
                    <td className="px-6 py-4 font-bold text-gray-900">
                      {log.admin_name}
                      <span className="block text-[10px] text-gray-400 font-normal mt-0.5">{log.admin_email}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded-md font-bold uppercase text-[9px] ${
                        log.action.includes("suspended") || log.action.includes("rejected") || log.action.includes("removed") || log.action.includes("deactivated")
                          ? "bg-red-50 text-red-700 border border-red-100"
                          : "bg-green-50 text-green-700 border border-green-100"
                      }`}>
                        {log.action.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-mono text-[10px] bg-gray-100 px-1.5 py-0.5 rounded text-gray-650">
                        {log.target_type}: {log.target_id?.slice(0, 8) || "N/A"}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-semibold text-gray-600 max-w-xs truncate" title={log.notes}>
                      {log.notes}
                    </td>
                    <td className="px-6 py-4 font-mono text-[10px] text-gray-400" suppressHydrationWarning>
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-20 text-gray-400">
            <p className="text-sm">No administrative log entries found.</p>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-between items-center px-6 py-4 border-t bg-gray-50/50">
            <span className="text-[10px] font-bold text-gray-400 uppercase">Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <Button
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                disabled={page === 1}
                variant="outline"
                size="sm"
                className="rounded-xl font-semibold"
              >
                Previous
              </Button>
              <Button
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                disabled={page === totalPages}
                variant="outline"
                size="sm"
                className="rounded-xl font-semibold"
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
