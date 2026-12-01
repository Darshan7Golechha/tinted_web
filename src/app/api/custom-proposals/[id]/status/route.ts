import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseCustomProposalRepository } from "@/infrastructure/orders/supabase-custom-proposal-repository";
import { SupabaseNotificationRepository } from "@/infrastructure/notifications/supabase-notification-repository";
import { ResendEmailService } from "@/infrastructure/notifications/email/ResendEmailService";
import { NotificationDispatchService } from "@/domain/notifications/services/NotificationDispatchService";
import { ProposalStatus } from "@/domain/orders/entities/custom-proposal";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: proposalId } = await params;
  const correlationId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to respond to proposals." } },
        { status: 401, headers: { "X-Request-ID": correlationId } }
      );
    }

    const body = await request.json();
    const { status } = body as { status: ProposalStatus };

    if (status !== "accepted" && status !== "declined") {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Status must be 'accepted' or 'declined'." } },
        { status: 400, headers: { "X-Request-ID": correlationId } }
      );
    }

    const proposalRepo = new SupabaseCustomProposalRepository(supabase);
    const proposal = await proposalRepo.getProposalById(proposalId);

    if (!proposal) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Proposal not found." } },
        { status: 404, headers: { "X-Request-ID": correlationId } }
      );
    }

    if (proposal.buyerId !== user.id) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Only the buyer can respond to this proposal." } },
        { status: 403, headers: { "X-Request-ID": correlationId } }
      );
    }

    if (proposal.status === "paid") {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "This proposal is already paid and completed." } },
        { status: 400, headers: { "X-Request-ID": correlationId } }
      );
    }

    // Update proposal status in DB
    await proposalRepo.updateProposalStatus(proposalId, status);

    // Update proposal content in chat_messages if present
    const { data: proposalMsgs } = await supabase
      .from("chat_messages")
      .select("id, content")
      .eq("chat_id", proposal.chatId)
      .eq("message_type", "proposal");

    if (proposalMsgs) {
      for (const msg of proposalMsgs) {
        try {
          const parsed = JSON.parse(msg.content);
          if (parsed.proposalId === proposalId) {
            parsed.status = status;
            await supabase
              .from("chat_messages")
              .update({ content: JSON.stringify(parsed) })
              .eq("id", msg.id);
          }
        } catch {}
      }
    }

    const actionText = status === "accepted" ? "accepted the proposal" : "declined the proposal";
    await supabase.from("chat_messages").insert({
      chat_id: proposal.chatId,
      sender_id: user.id,
      message_type: "text",
      content: `Buyer ${actionText} of ₹${proposal.price.toLocaleString("en-IN")}.`,
    });

    await supabase
      .from("chats")
      .update({
        last_message: `Buyer ${actionText}`,
        last_message_at: new Date().toISOString(),
      })
      .eq("id", proposal.chatId);

    // Notify seller
    try {
      const notificationRepo = new SupabaseNotificationRepository(supabase);
      const emailService = new ResendEmailService();
      const dispatchService = new NotificationDispatchService(notificationRepo, emailService, supabase);

      const notifTitle = status === "accepted" ? "🎉 Proposal Accepted!" : "Proposal Declined";
      const notifBody = status === "accepted"
        ? `Buyer accepted your proposal of ₹${proposal.price.toLocaleString("en-IN")} for "${proposal.title}". Payment pending.`
        : `Buyer declined your proposal for "${proposal.title}".`;

      await dispatchService.dispatch(
        proposal.sellerId,
        "custom_request_responded",
        notifTitle,
        notifBody,
        `/chats?chatId=${proposal.chatId}`,
        { proposalId: proposal.id, status }
      );
    } catch (notifErr) {
      console.error("[API Proposal Status PATCH] Notification error:", notifErr);
    }

    return NextResponse.json(
      { success: true, status },
      { status: 200, headers: { "X-Request-ID": correlationId } }
    );
  } catch (error: any) {
    console.error("[API Proposal Status PATCH] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: error.message || "Failed to update proposal status." } },
      { status: 500, headers: { "X-Request-ID": correlationId } }
    );
  }
}
