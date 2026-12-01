import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { SupabasePaymentRepository } from "@/infrastructure/payments/supabase-payment-repository";
import { SupabaseLedgerRepository } from "@/infrastructure/payments/supabase-ledger-repository";
import { SupabaseCheckoutSessionRepository } from "@/infrastructure/cart/supabase-checkout-session-repository";
import { SupabaseOrderRepository } from "@/infrastructure/orders/supabase-order-repository";
import { SupabaseCartRepository } from "@/infrastructure/cart/supabase-cart-repository";
import { HandlePaymentWebhook } from "@/application/payments/use-cases/HandlePaymentWebhook";
import { verifyWebhookSignature } from "@/infrastructure/payments/razorpay-client";
import { SupabaseNotificationRepository } from "@/infrastructure/notifications/supabase-notification-repository";
import { ResendEmailService } from "@/infrastructure/notifications/email/ResendEmailService";
import { NotificationDispatchService } from "@/domain/notifications/services/NotificationDispatchService";

/**
 * Razorpay Webhook Handler
 *
 * - NO auth middleware — Razorpay sends this directly
 * - First action: verify X-Razorpay-Signature header
 * - Always return 200 to Razorpay even on internal errors (log internally)
 * - Uses service_role Supabase client (bypasses RLS)
 */
export async function POST(request: Request) {
  let rawBody: string;

  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }

  // 1. Verify webhook signature (HMAC-SHA256)
  const signature = request.headers.get("x-razorpay-signature") || "";

  if (!signature) {
    console.error("[Webhook] Missing X-Razorpay-Signature header");
    return NextResponse.json(
      { error: "Missing signature" },
      { status: 400 }
    );
  }

  const isValid = verifyWebhookSignature(rawBody, signature);

  if (!isValid) {
    console.error(
      "[Webhook] SECURITY ALERT: Invalid webhook signature. Possible replay attack."
    );
    return NextResponse.json(
      { error: "Invalid signature" },
      { status: 400 }
    );
  }

  // 2. Parse the event
  let event: string;
  let payload: any;

  try {
    const body = JSON.parse(rawBody);
    event = body.event;
    payload = body.payload;
  } catch {
    console.error("[Webhook] Failed to parse webhook body");
    return NextResponse.json(
      { error: "Invalid JSON" },
      { status: 400 }
    );
  }

  // 3. Use service_role client to bypass RLS
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const paymentRepository = new SupabasePaymentRepository(supabase);
  const ledgerRepository = new SupabaseLedgerRepository(supabase);
  const checkoutSessionRepository = new SupabaseCheckoutSessionRepository(
    supabase
  );
  const orderRepository = new SupabaseOrderRepository(supabase);
  const cartRepository = new SupabaseCartRepository(supabase);

  const notificationRepo = new SupabaseNotificationRepository(supabase);
  const emailService = new ResendEmailService();
  const dispatchService = new NotificationDispatchService(
    notificationRepo,
    emailService,
    supabase
  );

  const handler = new HandlePaymentWebhook(
    paymentRepository,
    ledgerRepository,
    checkoutSessionRepository,
    orderRepository,
    cartRepository,
    dispatchService
  );

  // 4. Process the webhook — always return 200 to Razorpay
  try {
    await handler.execute(event, payload);
    console.log(`[Webhook] Successfully processed event: ${event}`);
  } catch (err: any) {
    // Log error but still return 200 to Razorpay
    // Prevents Razorpay from retrying failed webhooks indefinitely
    console.error(
      `[Webhook] Error processing event ${event}:`,
      err.message || err
    );
  }

  return NextResponse.json({ status: "ok" }, { status: 200 });
}
