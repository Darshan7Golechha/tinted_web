"use client";

import { useEffect, useState } from "react";
import { 
  Search, 
  UserX, 
  UserCheck, 
  Loader2, 
  AlertTriangle 
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";

interface User {
  id: string;
  email: string;
  full_name: string;
  role: "buyer" | "seller" | "corporate" | "admin";
  is_active: boolean;
  created_at: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter state
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [isActive, setIsActive] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [actionUserId, setActionUserId] = useState<string | null>(null);

  async function loadUsers() {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "15",
        q: search,
        role,
        is_active: isActive,
      });

      const res = await fetch(`/api/admin/users?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to fetch users.");
      }
      setUsers(json.data || []);
      setTotalPages(json.meta?.total_pages || 1);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, [page, role, isActive]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadUsers();
  };

  const handleToggleStatus = async (user: User) => {
    setActionUserId(user.id);
    const action = user.is_active ? "suspend" : "unsuspend";
    try {
      const res = await fetch(`/api/admin/users/${user.id}/${action}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || `Failed to ${action} user.`);
      }
      // Update local state
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, is_active: !user.is_active } : u))
      );
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionUserId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 tracking-tight font-display">User Directory</h2>
        <p className="text-sm text-gray-500">Manage buyer, seller, and corporate accounts, and handle suspensions.</p>
      </div>

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-2xl border shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <input
            type="text"
            placeholder="Search email, name, store..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10"
          />
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
        </form>

        <div className="flex flex-wrap gap-3 w-full md:w-auto">
          {/* Role Filter */}
          <select
            value={role}
            onChange={(e) => { setRole(e.target.value); setPage(1); }}
            className="border rounded-xl px-3 py-2 text-xs font-semibold bg-white text-gray-700"
          >
            <option value="">All Roles</option>
            <option value="buyer">Buyer</option>
            <option value="seller">Seller</option>
            <option value="corporate">Corporate</option>
            <option value="admin">Admin</option>
          </select>

          {/* Status Filter */}
          <select
            value={isActive}
            onChange={(e) => { setIsActive(e.target.value); setPage(1); }}
            className="border rounded-xl px-3 py-2 text-xs font-semibold bg-white text-gray-700"
          >
            <option value="">All Statuses</option>
            <option value="true">Active Only</option>
            <option value="false">Suspended Only</option>
          </select>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-650 text-indigo-600" />
            <p className="text-xs text-gray-400">Loading user catalog...</p>
          </div>
        ) : users.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50/70 border-b uppercase text-[10px] font-bold text-gray-400 tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Name</th>
                  <th className="px-6 py-3.5">Email</th>
                  <th className="px-6 py-3.5">Role</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Joined</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y text-gray-700 font-medium">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50/40">
                    <td className="px-6 py-4 font-bold text-gray-900">{u.full_name || "N/A"}</td>
                    <td className="px-6 py-4">{u.email}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded-md font-bold uppercase text-[9px] ${
                        u.role === "admin" 
                          ? "bg-purple-50 text-purple-700 border border-purple-100"
                          : u.role === "seller"
                          ? "bg-sky-50 text-sky-700 border border-sky-100"
                          : u.role === "corporate"
                          ? "bg-pink-50 text-pink-700 border border-pink-100"
                          : "bg-gray-100 text-gray-600"
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                        u.is_active ? "text-green-600" : "text-red-500"
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${u.is_active ? "bg-green-500" : "bg-red-500"}`} />
                        {u.is_active ? "Active" : "Suspended"}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-mono text-[10px] text-gray-400" suppressHydrationWarning>
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {u.role !== "admin" && (
                        <Button
                          onClick={() => handleToggleStatus(u)}
                          disabled={actionUserId === u.id}
                          variant="ghost"
                          size="sm"
                          className={`rounded-xl font-bold text-xs h-8 ${
                            u.is_active 
                              ? "text-red-600 hover:bg-red-50" 
                              : "text-green-700 hover:bg-green-50"
                          }`}
                        >
                          {actionUserId === u.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : u.is_active ? (
                            <span className="flex items-center gap-1"><UserX className="w-3.5 h-3.5" /> Suspend</span>
                          ) : (
                            <span className="flex items-center gap-1"><UserCheck className="w-3.5 h-3.5" /> Restore</span>
                          )}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-20 text-gray-400">
            <p className="text-sm">No users match the search filters.</p>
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
