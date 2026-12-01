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
    // 1. Update kyc_status to approved in seller_profiles
    const { error: updateProfileError } = await supabase
      .from("seller_profiles")
      .update({ kyc_status: "approved" })
      .eq("id", sellerId);

    if (updateProfileError) throw updateProfileError;

    // 2. Update all pending seller_documents to approved
    await supabase
      .from("seller_documents")
      .update({ status: "approved" })
      .eq("seller_id", sellerId)
      .eq("status", "pending");

    // 3. Update reviewed_at and reviewed_by in seller_kyc
    await supabase
      .from("seller_kyc")
      .upsert({
        id: sellerId,
        reviewed_at: new Date().toISOString(),
        reviewed_by: adminUser.id,
      });

    // 4. Log action to admin_audit_log
    const { error: auditError } = await supabase
      .from("admin_audit_log")
      .insert({
        admin_id: adminUser.id,
        action: "kyc_approved",
        target_type: "seller_profile",
        target_id: sellerId,
        notes: "Seller KYC approved.",
      });

    if (auditError) console.error("Audit log insert failed:", auditError);

    // 5. Send in-app and email notification to seller via Resend
    try {
      const notificationRepo = new SupabaseNotificationRepository(supabase);
      const emailService = new ResendEmailService();
      const dispatchService = new NotificationDispatchService(notificationRepo, emailService, supabase);

      await dispatchService.dispatch(
        sellerId,
        "kyc_approved",
        "🎉 KYC Verification Approved!",
        "Your seller account has been verified! You can now publish products on Tinted.",
        "/dashboard",
        { sellerId }
      );
    } catch (notifError: any) {
      console.error("KYC approve notification failed:", notifError.message || notifError);
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/kyc");
    revalidatePath("/dashboard/products");

    return NextResponse.json({
      data: { success: true, message: "KYC approved successfully." },
    }, { status: 200 });
  } catch (error: any) {
    console.error("[API Admin KYC Approve PATCH] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to approve KYC." } },
      { status: 500 }
    );
  }
}

