import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseCustomProposalRepository } from "@/infrastructure/orders/supabase-custom-proposal-repository";
import { SupabaseOrderRepository } from "@/infrastructure/orders/supabase-order-repository";
import { SupabaseLedgerRepository } from "@/infrastructure/payments/supabase-ledger-repository";
import { SupabaseNotificationRepository } from "@/infrastructure/notifications/supabase-notification-repository";
import { ResendEmailService } from "@/infrastructure/notifications/email/ResendEmailService";
import { NotificationDispatchService } from "@/domain/notifications/services/NotificationDispatchService";
import { Money } from "@/domain/shared/value-objects/money";

export async function POST(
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
        { error: { code: "UNAUTHORIZED", message: "Please sign in to complete payment." } },
        { status: 401, headers: { "X-Request-ID": correlationId } }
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
        { error: { code: "FORBIDDEN", message: "Only the buyer can pay for this proposal." } },
        { status: 403, headers: { "X-Request-ID": correlationId } }
      );
    }

    if (proposal.status === "paid" && proposal.orderId) {
      return NextResponse.json(
        { data: { success: true, orderId: proposal.orderId, alreadyPaid: true } },
        { status: 200, headers: { "X-Request-ID": correlationId } }
      );
    }

    if (proposal.status !== "accepted") {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Proposal must be accepted before payment." } },
        { status: 400, headers: { "X-Request-ID": correlationId } }
      );
    }

    // 1. Create real Order in DB
    const orderRepo = new SupabaseOrderRepository(supabase);
    const proposalPriceMoney = Money.fromINR(proposal.price);
    const platformFeeMoney = proposalPriceMoney.multiply(0.05);
    const unitPriceMoney = Money.fromINR(proposal.price / proposal.quantity);

    const order = await orderRepo.createOrder(
      {
        buyerId: proposal.buyerId,
        sellerId: proposal.sellerId,
        totalPrice: proposalPriceMoney.inr,
        shippingCost: 0,
        giftWrapCost: 0,
        platformFee: platformFeeMoney.inr, // 5% platform fee
        giftMessage: null,
        noteToSeller: proposal.notes || `Custom Proposal Order: ${proposal.title}`,
        addressId: null,
        checkoutSessionId: null,
      },
      [
        {
          productId: proposal.customRequestId,
          variantId: null,
          quantity: proposal.quantity,
          unitPrice: unitPriceMoney.inr,
          personalisationDetails: `Bespoke Creation: ${proposal.title}`,
        },
      ]
    );

    // 2. Update Proposal Status to Paid
    await proposalRepo.updateProposalStatus(proposalId, "paid", order.id);

    // 3. Post Paid confirmation in chat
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
            parsed.status = "paid";
            parsed.orderId = order.id;
            await supabase
              .from("chat_messages")
              .update({ content: JSON.stringify(parsed) })
              .eq("id", msg.id);
          }
        } catch {}
      }
    }

    await supabase.from("chat_messages").insert({
      chat_id: proposal.chatId,
      sender_id: user.id,
      message_type: "text",
      content: `💳 Payment confirmed for ₹${proposal.price.toLocaleString("en-IN")}! Order #${order.id.slice(0, 8)} has been placed.`,
    });

    await supabase
      .from("chats")
      .update({
        last_message: `💳 Payment confirmed! Order #${order.id.slice(0, 8)}`,
        last_message_at: new Date().toISOString(),
      })
      .eq("id", proposal.chatId);

    // 4. Create Ledger Entries
    try {
      const ledgerRepo = new SupabaseLedgerRepository(supabase);
      const amountPaise = proposalPriceMoney.paise;
      const platformFeePaise = platformFeeMoney.paise;
      const sellerEarningPaise = proposalPriceMoney.subtract(platformFeeMoney).paise;

      await ledgerRepo.append({
        entryType: "payment_received",
        orderId: order.id,
        paymentId: `prop_${proposal.id}`,
        buyerId: proposal.buyerId,
        sellerId: proposal.sellerId,
        amountPaise: amountPaise,
        description: `Custom Proposal Payment: ${proposal.title}`,
        metadata: { proposalId: proposal.id },
      });

      await ledgerRepo.append({
        entryType: "platform_commission",
        orderId: order.id,
        paymentId: `prop_${proposal.id}`,
        buyerId: proposal.buyerId,
        sellerId: proposal.sellerId,
        amountPaise: -platformFeePaise,
        description: `Platform Fee for Custom Proposal: ${proposal.title}`,
        metadata: { proposalId: proposal.id },
      });

      await ledgerRepo.append({
        entryType: "seller_earning",
        orderId: order.id,
        paymentId: `prop_${proposal.id}`,
        buyerId: proposal.buyerId,
        sellerId: proposal.sellerId,
        amountPaise: sellerEarningPaise,
        description: `Seller Net Earning for Custom Proposal: ${proposal.title}`,
        metadata: { proposalId: proposal.id },
      });
    } catch (ledgerErr) {
      console.error("[API Proposal Checkout] Ledger creation error:", ledgerErr);
    }

    // 5. Dispatch Notifications
    try {
      const notificationRepo = new SupabaseNotificationRepository(supabase);
      const emailService = new ResendEmailService();
      const dispatchService = new NotificationDispatchService(notificationRepo, emailService, supabase);

      // Notify seller
      await dispatchService.dispatch(
        proposal.sellerId,
        "order_placed",
        "🎉 Custom Order Placed & Paid!",
        `Payment of ₹${proposal.price.toLocaleString("en-IN")} confirmed for custom request "${proposal.title}". Order ID: #${order.id.slice(0, 8)}.`,
        `/dashboard/orders`,
        { orderId: order.id, proposalId: proposal.id }
      );

      // Notify buyer
      await dispatchService.dispatch(
        proposal.buyerId,
        "order_paid",
        "🛍️ Custom Order Confirmed!",
        `Your payment of ₹${proposal.price.toLocaleString("en-IN")} was confirmed for "${proposal.title}". Track your order details.`,
        `/orders/${order.id}`,
        { orderId: order.id, proposalId: proposal.id }
      );
    } catch (notifErr) {
      console.error("[API Proposal Checkout] Notification error:", notifErr);
    }

    return NextResponse.json(
      { data: { success: true, orderId: order.id } },
      { status: 200, headers: { "X-Request-ID": correlationId } }
    );
  } catch (error: any) {
    console.error("[API Proposal Checkout POST] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: error.message || "Failed to process proposal payment." } },
      { status: 500, headers: { "X-Request-ID": correlationId } }
    );
  }
}
