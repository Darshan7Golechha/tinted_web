import type { SupabaseClient } from "@supabase/supabase-js";

// Extend this union as new admin actions are added — keeping it typed
// prevents typos from silently entering the audit log.
export type AdminAction =
  | "kyc_approved"
  | "kyc_rejected"
  | "seller_suspended"
  | "seller_unsuspended"
  | "seller_warning_issued"
  | "review_removed"
  | "review_approved"
  | "dispute_resolved"
  | "admin_invited"
  | "admin_deactivated"
  | "verification_badge_revoked"
  | "order_status_overridden";

export type AuditTargetType =
  | "seller"
  | "buyer"
  | "corporate"
  | "admin"
  | "order"
  | "review"
  | "dispute"
  | "kyc";

interface LogAdminActionParams {
  adminId: string;
  action: AdminAction;
  targetType: AuditTargetType;
  targetId: string;
  notes?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Writes one row to admin_audit_log.
 *
 * Never throws — a logging failure must never block the operation being
 * audited. Errors are printed to stderr for alerting/monitoring.
 */
export async function logAdminAction(
  supabase: SupabaseClient,
  params: LogAdminActionParams
): Promise<void> {
  const { error } = await supabase.from("admin_audit_log").insert({
    admin_id:    params.adminId,
    action:      params.action,
    target_type: params.targetType,
    target_id:   params.targetId,
    notes:       params.notes ?? null,
    metadata:    params.metadata ?? null,
  });

  if (error) {
    console.error(
      "[AuditLog] Failed to write audit record — this must be investigated:",
      { error: error.message, params }
    );
  }
}
