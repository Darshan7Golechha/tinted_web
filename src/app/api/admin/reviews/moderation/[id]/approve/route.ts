import { NextResponse } from "next/server";
import { checkAdminAuth } from "../../../../auth-helper";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await checkAdminAuth(request);
  if (auth.errorResponse) return auth.errorResponse;

  const { id: reviewId } = await params;
  const { user: adminUser, supabase } = auth;
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") === "vendor" ? "vendor" : "product";
  const table = type === "vendor" ? "vendor_reviews" : "product_reviews";

  try {
    // 1. Update moderation_status to approved
    const { error: updateError } = await supabase
      .from(table)
      .update({ moderation_status: "approved" })
      .eq("id", reviewId);

    if (updateError) throw updateError;

    // 2. Log action to admin_audit_log
    const { error: auditError } = await supabase
      .from("admin_audit_log")
      .insert({
        admin_id: adminUser.id,
        action: "review_approved",
        target_type: type === "vendor" ? "vendor_review" : "product_review",
        target_id: reviewId,
        notes: `Flagged ${type} review approved.`,
      });

    if (auditError) console.error("Audit log insert failed:", auditError);

    return NextResponse.json({
      data: { success: true, message: "Review approved successfully." },
    }, { status: 200 });
  } catch (error: any) {
    console.error("[API Admin Review Approve PATCH] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to approve review." } },
      { status: 500 }
    );
  }
}
