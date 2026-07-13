import { NextResponse } from "next/server";
import { checkAdminAuth } from "../../../auth-helper";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await checkAdminAuth(request);
  if (auth.errorResponse) return auth.errorResponse;

  const { id: userId } = await params;
  const { user: adminUser, supabase } = auth;

  try {
    // 1. Update is_active to true in profiles
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ is_active: true })
      .eq("id", userId);

    if (updateError) throw updateError;

    // 2. Log action to admin_audit_log
    const { error: auditError } = await supabase
      .from("admin_audit_log")
      .insert({
        admin_id: adminUser.id,
        action: "user_unsuspended",
        target_type: "profile",
        target_id: userId,
        notes: `User account unsuspended.`,
      });

    if (auditError) console.error("Audit log insert failed:", auditError);

    return NextResponse.json({
      data: { success: true, message: "User account unsuspended successfully." },
    }, { status: 200 });
  } catch (error: any) {
    console.error("[API Admin User Unsuspend PATCH] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to unsuspend user." } },
      { status: 500 }
    );
  }
}
