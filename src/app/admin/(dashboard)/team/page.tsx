"use client";

import { useEffect, useState } from "react";
import { 
  ShieldCheck, 
  UserPlus, 
  Trash2, 
  Loader2, 
  AlertTriangle, 
  Copy, 
  Check 
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { createAdminInvite } from "../invite/actions";

interface AdminMember {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
  is_superadmin: boolean;
  two_fa_enabled: boolean;
}

export default function AdminTeamPage() {
  const [team, setTeam] = useState<AdminMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Invite states
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [actionAdminId, setActionAdminId] = useState<string | null>(null);

  async function loadTeam() {
    try {
      const res = await fetch("/api/admin/team");
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to load team members.");
      }
      setTeam(json.data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTeam();
  }, []);

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    setInviting(true);
    setInviteLink(null);
    setCopied(false);
    try {
      const link = await createAdminInvite(inviteEmail);
      setInviteLink(link);
      setInviteEmail("");
    } catch (err: any) {
      alert(err.message || "Failed to generate invite.");
    } finally {
      setInviting(false);
    }
  };

  const handleCopy = () => {
    if (!inviteLink) return;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(inviteLink).catch((err) => {
        console.warn("Failed to copy invite link:", err);
      });
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDeactivate = async (member: AdminMember) => {
    if (!confirm(`Are you sure you want to deactivate ${member.full_name || member.email}? They will immediately lose access to admin functionalities.`)) {
      return;
    }
    setActionAdminId(member.id);
    try {
      const res = await fetch(`/api/admin/team/${member.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to deactivate admin.");
      }
      // Update locally
      setTeam((prev) =>
        prev.map((a) => (a.id === member.id ? { ...a, is_active: false } : a))
      );
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionAdminId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Title */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 tracking-tight font-display">Team Management</h2>
        <p className="text-sm text-gray-500">Invite new team members, manage administrator credentials, and set roles.</p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Invite section */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm max-w-2xl space-y-4">
        <div>
          <h3 className="font-bold text-gray-900 text-base">Invite Administrator</h3>
          <p className="text-xs text-gray-400">Generate a secure one-time registration link (Superadmin permissions required).</p>
        </div>

        <form onSubmit={handleCreateInvite} className="flex gap-3">
          <input
            type="email"
            required
            placeholder="admin.colleague@example.com"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            className="flex-grow max-w-md border rounded-xl px-4 py-2.5 text-xs font-semibold focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10"
          />
          <Button
            type="submit"
            disabled={inviting || !inviteEmail.trim()}
            className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shrink-0 flex items-center gap-1.5"
          >
            {inviting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <UserPlus className="w-4 h-4" />
            )}
            <span>Generate Link</span>
          </Button>
        </form>

        {inviteLink && (
          <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-4 flex gap-3 items-center justify-between animate-fade-in">
            <div className="min-w-0 flex-grow">
              <p className="text-[10px] text-gray-400 font-bold uppercase">Invite Link (Expires in 48h)</p>
              <p className="text-xs text-indigo-950 font-mono truncate select-all mt-1">{inviteLink}</p>
            </div>
            <Button
              onClick={handleCopy}
              variant="outline"
              size="sm"
              className="rounded-xl border-indigo-200 text-indigo-700 hover:bg-indigo-50 font-bold text-xs shrink-0 flex items-center gap-1"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copy
                </>
              )}
            </Button>
          </div>
        )}
      </div>

      {/* Team directory */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b bg-gray-50/30">
          <h3 className="font-bold text-gray-900 text-base flex items-center gap-1.5">
            <ShieldCheck className="w-5 h-5 text-indigo-500" /> Active Administrators
          </h3>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-650 text-indigo-600" />
            <p className="text-xs text-gray-400">Loading admin roster...</p>
          </div>
        ) : team.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50/70 border-b uppercase text-[10px] font-bold text-gray-400 tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Name</th>
                  <th className="px-6 py-3.5">Email</th>
                  <th className="px-6 py-3.5">Type</th>
                  <th className="px-6 py-3.5">2FA Setup</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y text-gray-700 font-medium">
                {team.map((member) => (
                  <tr key={member.id} className="hover:bg-gray-50/40">
                    <td className="px-6 py-4 font-bold text-gray-900">{member.full_name || "Admin Colleague"}</td>
                    <td className="px-6 py-4">{member.email}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                        member.is_superadmin 
                          ? "bg-red-50 text-red-700 border border-red-100" 
                          : "bg-gray-100 text-gray-600 border"
                      }`}>
                        {member.is_superadmin ? "Superadmin" : "Staff"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-[10px] font-semibold ${member.two_fa_enabled ? "text-green-600" : "text-gray-400"}`}>
                        {member.two_fa_enabled ? "Configured" : "Not Active"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                        member.is_active ? "text-green-600" : "text-red-500"
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${member.is_active ? "bg-green-500" : "bg-red-500"}`} />
                        {member.is_active ? "Active" : "Deactivated"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {!member.is_superadmin && member.is_active && (
                        <Button
                          onClick={() => handleDeactivate(member)}
                          disabled={actionAdminId === member.id}
                          variant="ghost"
                          size="sm"
                          className="rounded-xl text-red-600 hover:bg-red-50 font-bold text-xs h-8 flex items-center gap-1 ml-auto"
                        >
                          {actionAdminId === member.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <>
                              <Trash2 className="w-3.5 h-3.5" /> Deactivate
                            </>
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
            <p className="text-sm">No admin members found.</p>
          </div>
        )}
      </div>
    </div>
  );
}
