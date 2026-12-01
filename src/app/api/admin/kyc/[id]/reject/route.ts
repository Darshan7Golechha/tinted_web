import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { checkAdminAuth } from "../../../auth-helper";
import { SupabaseNotificationRepository } from "@/infrastructure/notifications/supabase-notification-repository";
import { ResendEmailService } from "@/infrastructure/notifications/email/ResendEmailService";
import { NotificationDispatchService } from "@/domain/notifications/services/NotificationDispatchService";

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

    // 5. Send in-app and email notification to seller via Resend
    try {
      const notificationRepo = new SupabaseNotificationRepository(supabase);
      const emailService = new ResendEmailService();
      const dispatchService = new NotificationDispatchService(notificationRepo, emailService, supabase);

      await dispatchService.dispatch(
        sellerId,
        "kyc_rejected",
        "⚠️ KYC Verification Update",
        `Your KYC verification request was declined. Reason: ${reason}`,
        "/dashboard/kyc",
        { sellerId, reason }
      );
    } catch (notifError: any) {
      console.error("KYC reject notification failed:", notifError.message || notifError);
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/kyc");
    revalidatePath("/dashboard/products");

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

