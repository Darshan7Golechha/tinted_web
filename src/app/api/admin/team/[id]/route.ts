import { NextResponse } from "next/server";
import { checkAdminAuth } from "../../auth-helper";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await checkAdminAuth(request);
  if (auth.errorResponse) return auth.errorResponse;

  const { id: adminId } = await params;
  const { user: currentUser, isSuperadmin, supabase } = auth;

  // 1. Enforce superadmin privileges
  if (!isSuperadmin) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Only superadmins can deactivate other administrators." } },
      { status: 403 }
    );
  }

  // 2. Prevent self-deactivation
  if (adminId === currentUser.id) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "You cannot deactivate your own superadmin account." } },
      { status: 400 }
    );
  }

  try {
    // 3. Set is_active = false in profiles
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ is_active: false })
      .eq("id", adminId)
      .eq("role", "admin");

    if (updateError) throw updateError;

    // 4. Log action to admin_audit_log
    const { error: auditError } = await supabase
      .from("admin_audit_log")
      .insert({
        admin_id: currentUser.id,
        action: "admin_deactivated",
        target_type: "profile",
        target_id: adminId,
        notes: "Administrator account deactivated.",
      });

    if (auditError) console.error("Audit log insert failed:", auditError);

    return NextResponse.json({
      data: { success: true, message: "Administrator account deactivated successfully." },
    }, { status: 200 });
  } catch (error: any) {
    console.error("[API Admin Team DELETE] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to deactivate administrator." } },
      { status: 500 }
    );
  }
}
