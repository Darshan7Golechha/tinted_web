import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseCustomProposalRepository } from "@/infrastructure/orders/supabase-custom-proposal-repository";
import { SupabaseNotificationRepository } from "@/infrastructure/notifications/supabase-notification-repository";
import { ResendEmailService } from "@/infrastructure/notifications/email/ResendEmailService";
import { NotificationDispatchService } from "@/domain/notifications/services/NotificationDispatchService";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: requestId } = await params;
  const correlationId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to send proposals." } },
        { status: 401, headers: { "X-Request-ID": correlationId } }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!profile || profile.role !== "seller") {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Only sellers can create custom proposals." } },
        { status: 403, headers: { "X-Request-ID": correlationId } }
      );
    }

    const { data: sellerProfile } = await supabase
      .from("seller_profiles")
      .select("is_verified, store_name")
      .eq("id", user.id)
      .single();

    if (!sellerProfile?.is_verified) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Get verified to send custom proposals." } },
        { status: 403, headers: { "X-Request-ID": correlationId } }
      );
    }

    // 1. Fetch custom request details
    const { data: customReq, error: reqError } = await supabase
      .from("custom_order_requests")
      .select("*")
      .eq("id", requestId)
      .single();

    if (reqError || !customReq) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Custom request not found." } },
        { status: 404, headers: { "X-Request-ID": correlationId } }
      );
    }

    const body = await request.json();
    const { price, estimated_delivery_date, images, notes, chat_id } = body;

    if (!price || parseFloat(price) <= 0) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Offered price must be greater than zero." } },
        { status: 400, headers: { "X-Request-ID": correlationId } }
      );
    }

    if (!estimated_delivery_date) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Estimated delivery date is required." } },
        { status: 400, headers: { "X-Request-ID": correlationId } }
      );
    }

    if (!chat_id) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Chat room ID is required." } },
        { status: 400, headers: { "X-Request-ID": correlationId } }
      );
    }

    const sellerId = user.id;
    const buyerId = customReq.buyer_id;
    const numPrice = parseFloat(price);
    const delDate = new Date(estimated_delivery_date);
    const quantity = customReq.metadata?.quantity || 1;

    const proposalRepo = new SupabaseCustomProposalRepository(supabase);
    const proposal = await proposalRepo.createProposal({
      customRequestId: requestId,
      chatId: chat_id,
      sellerId,
      buyerId,
      title: customReq.title,
      category: customReq.category,
      quantity,
      description: customReq.description,
      price: numPrice,
      estimatedDeliveryDate: delDate,
      images: images || customReq.reference_images || [],
      notes: notes || null,
    });

    // Post proposal payload as chat message
    const proposalPayload = {
      type: "custom_proposal",
      proposalId: proposal.id,
      customRequestId: requestId,
      chatId: chat_id,
      sellerId,
      buyerId,
      title: customReq.title,
      category: customReq.category,
      quantity,
      description: customReq.description,
      price: numPrice,
      estimatedDeliveryDate: delDate.toISOString(),
      images: proposal.images,
      notes: proposal.notes,
      status: "pending",
      storeName: sellerProfile.store_name || "Seller",
    };

    const messageContent = JSON.stringify(proposalPayload);

    await supabase.from("chat_messages").insert({
      chat_id,
      sender_id: sellerId,
      message_type: "proposal",
      content: messageContent,
    });

    const summaryText = `✨ Sent a Custom Proposal for ₹${numPrice.toLocaleString("en-IN")}`;

    await supabase
      .from("chats")
      .update({
        last_message: summaryText,
        last_message_at: new Date().toISOString(),
      })
      .eq("id", chat_id);

    // Dispatch notification to buyer
    try {
      const notificationRepo = new SupabaseNotificationRepository(supabase);
      const emailService = new ResendEmailService();
      const dispatchService = new NotificationDispatchService(notificationRepo, emailService, supabase);

      await dispatchService.dispatch(
        buyerId,
        "custom_request_responded",
        "✨ New Custom Proposal Received!",
        `${sellerProfile.store_name || "Seller"} sent a proposal of ₹${numPrice.toLocaleString("en-IN")} for your request "${customReq.title}".`,
        `/chats?chatId=${chat_id}`,
        { proposalId: proposal.id, customRequestId: requestId, chatId: chat_id, price: numPrice }
      );
    } catch (notifErr) {
      console.error("[API Proposals POST] Notification error:", notifErr);
    }

    return NextResponse.json(
      { data: proposal },
      { status: 201, headers: { "X-Request-ID": correlationId } }
    );
  } catch (error: any) {
    console.error("[API Proposals POST] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: error.message || "Failed to create custom proposal." } },
      { status: 500, headers: { "X-Request-ID": correlationId } }
    );
  }
}
