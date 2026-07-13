import { NextResponse } from "next/server";
import { checkAdminAuth } from "../../../auth-helper";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await checkAdminAuth(request);
  if (auth.errorResponse) return auth.errorResponse;

  const { id: sellerId } = await params;
  const { user: adminUser, supabase } = auth;

  try {
    const body = await request.json();
    const reason = body.reason || "Documents submitted were incomplete or invalid.";

    // 1. Update kyc_status to rejected in seller_profiles
    const { error: updateProfileError } = await supabase
      .from("seller_profiles")
      .update({ kyc_status: "rejected" })
      .eq("id", sellerId);

    if (updateProfileError) throw updateProfileError;

    // 2. Reject pending documents in seller_documents
    await supabase
      .from("seller_documents")
      .update({ status: "rejected" })
      .eq("seller_id", sellerId)
      .eq("status", "pending");

    // 3. Upsert rejection details into seller_kyc
    await supabase
      .from("seller_kyc")
      .upsert({
        id: sellerId,
        rejection_reason: reason,
        reviewed_at: new Date().toISOString(),
        reviewed_by: adminUser.id,
      });

    // 4. Log action to admin_audit_log
    const { error: auditError } = await supabase
      .from("admin_audit_log")
      .insert({
        admin_id: adminUser.id,
        action: "kyc_rejected",
        target_type: "seller_profile",
        target_id: sellerId,
        notes: `Seller KYC rejected: ${reason}`,
      });

    if (auditError) console.error("Audit log insert failed:", auditError);

    return NextResponse.json({
      data: { success: true, message: "KYC rejected successfully." },
    }, { status: 200 });
  } catch (error: any) {
    console.error("[API Admin KYC Reject PATCH] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to reject KYC." } },
      { status: 500 }
    );
  }
}
