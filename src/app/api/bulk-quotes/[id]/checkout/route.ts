import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseBulkRequestRepository } from "@/infrastructure/bulk-orders/supabase-bulk-request-repository";
import { SupabaseChatRepository } from "@/infrastructure/chat/supabase-chat-repository";
import { SupabaseLedgerRepository } from "@/infrastructure/payments/supabase-ledger-repository";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";
import { Money } from "@/domain/shared/value-objects/money";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: quoteId } = await params;
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to proceed with payment." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const bulkRepo = new SupabaseBulkRequestRepository(supabase);
    const chatRepo = new SupabaseChatRepository(supabase);
    const ledgerRepo = new SupabaseLedgerRepository(supabase);

    const quote = await bulkRepo.getQuoteById(quoteId);
    if (!quote) {
      throw new NotFoundError("Quote not found.");
    }

    const bulkReq = await bulkRepo.getBulkRequestById(quote.bulkRequestId);
    if (!bulkReq) {
      throw new NotFoundError("Bulk order request not found.");
    }

    if (bulkReq.buyerId !== user.id) {
      throw new ForbiddenError("Only the buyer can checkout this bulk quote.");
    }

    if (quote.status !== "accepted") {
      throw new ValidationError("Quote must be accepted before payment.");
    }

    if (quote.orderId) {
      return NextResponse.json(
        { data: { orderId: quote.orderId } },
        { status: 200, headers: { "X-Request-ID": requestId } }
      );
    }

    // 1. Fetch default address for buyer if available
    const { data: address } = await supabase
      .from("user_addresses")
      .select("id")
      .eq("user_id", user.id)
      .limit(1)
      .maybeSingle();

    const orderId = crypto.randomUUID();

    // 2. Create Tinted Order
    const { data: newOrder, error: orderErr } = await supabase
      .from("orders")
      .insert({
        id: orderId,
        buyer_id: user.id,
        seller_id: bulkReq.sellerId,
        status: "paid",
        total_price: quote.totalPrice,
        shipping_cost: quote.shippingCost,
        gift_wrap_cost: 0,
        platform_fee: 0,
        address_id: address?.id || null,
        note_to_seller: `Bulk Order Quote v${quote.version}: ${bulkReq.customizationDetails}`,
      })
      .select()
      .single();

    if (orderErr || !newOrder) {
      throw new Error(`Failed to create order: ${orderErr?.message || "Unknown error"}`);
    }

    // 3. Create Order Item
    await supabase.from("order_items").insert({
      order_id: newOrder.id,
      product_id: bulkReq.productId,
      variant_id: null,
      quantity: quote.quantity,
      unit_price: quote.unitPrice,
      personalisation_details: bulkReq.customizationDetails,
    });

    // 4. Update Quote and Bulk Request status
    await bulkRepo.updateQuoteStatus(quote.id, "accepted", newOrder.id);
    await bulkRepo.updateBulkRequestStatus(bulkReq.id, "PAID");

    // 5. Append Ledger entries (fail-safe audit log)
    try {
      const totalMoney = Money.fromINR(quote.totalPrice);
      const shippingMoney = Money.fromINR(quote.shippingCost);
      const subtotalMoney = totalMoney.subtract(shippingMoney);
      const commissionMoney = subtotalMoney.platformFee();
      const sellerEarningMoney = subtotalMoney.subtract(commissionMoney);

      const subtotalPaise = subtotalMoney.paise;
      const totalPaise = totalMoney.paise;
      const commissionPaise = commissionMoney.paise;
      const sellerEarningPaise = sellerEarningMoney.paise;

      await ledgerRepo.append({
        entryType: "payment_received",
        orderId: newOrder.id,
        paymentId: null,
        sellerId: null,
        buyerId: user.id,
        amountPaise: totalPaise,
        description: `Bulk Order Payment received for order ${newOrder.id.slice(0, 8)}. Amount: ₹${quote.totalPrice}`,
        metadata: { bulkRequestId: bulkReq.id, quoteId: quote.id },
      });

      await ledgerRepo.append({
        entryType: "platform_commission",
        orderId: newOrder.id,
        paymentId: null,
        sellerId: bulkReq.sellerId,
        buyerId: null,
        amountPaise: -commissionPaise,
        description: `Platform commission (1%) for bulk order ${newOrder.id.slice(0, 8)}. Deducted: ₹${(commissionPaise / 100).toFixed(2)}`,
        metadata: null,
      });

      await ledgerRepo.append({
        entryType: "seller_earning",
        orderId: newOrder.id,
        paymentId: null,
        sellerId: bulkReq.sellerId,
        buyerId: null,
        amountPaise: sellerEarningPaise,
        description: `Seller earning for bulk order ${newOrder.id.slice(0, 8)}. Credited: ₹${(sellerEarningPaise / 100).toFixed(2)}`,
        metadata: null,
      });
    } catch (ledgerErr: any) {
      console.warn("[API Bulk Quote Checkout] Ledger append notice:", ledgerErr?.message);
    }

    // 6. Send payment_completed & order_created messages to chat
    if (bulkReq.chatId) {
      await chatRepo.sendMessage(
        bulkReq.chatId,
        user.id,
        "payment_completed",
        JSON.stringify({
          bulkRequestId: bulkReq.id,
          quoteId: quote.id,
          orderId: newOrder.id,
          amountPaid: quote.totalPrice,
          status: "PAID",
        }),
        null
      );

      await chatRepo.sendMessage(
        bulkReq.chatId,
        user.id,
        "order_created",
        JSON.stringify({
          bulkRequestId: bulkReq.id,
          orderId: newOrder.id,
          totalPrice: quote.totalPrice,
          quantity: quote.quantity,
          status: "paid",
        }),
        null
      );
    }

    return NextResponse.json({ data: { orderId: newOrder.id } }, { status: 200, headers: { "X-Request-ID": requestId } });
  } catch (error: any) {
    if (error instanceof ValidationError) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: error.message } },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: error.message } },
        { status: 403, headers: { "X-Request-ID": requestId } }
      );
    }
    if (error instanceof NotFoundError) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: error.message } },
        { status: 404, headers: { "X-Request-ID": requestId } }
      );
    }

    console.error("[API Bulk Quote Checkout] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: error?.message || "Failed to complete bulk checkout." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
