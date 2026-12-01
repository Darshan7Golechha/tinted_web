import { PaymentRepository } from "@/domain/payments/repositories/PaymentRepository";
import { LedgerRepository } from "@/domain/payments/repositories/LedgerRepository";
import { CheckoutSessionRepository } from "@/domain/cart/repositories/checkout-session-repository";
import { OrderRepository } from "@/domain/orders/repositories/order-repository";
import { CartRepository } from "@/domain/cart/repositories/cart-repository";
import { PlaceOrder } from "@/application/orders/use-cases/PlaceOrder";
import { verifyWebhookSignature } from "@/infrastructure/payments/razorpay-client";
import { Money } from "@/domain/shared/value-objects/money";

import { NotificationDispatchService } from "@/domain/notifications/services/NotificationDispatchService";

export interface WebhookPayload {
  event: string;
  payload: {
    payment?: { entity: any };
    refund?: { entity: any };
    order?: { entity: any };
  };
}

export class HandlePaymentWebhook {
  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly ledgerRepository: LedgerRepository,
    private readonly checkoutSessionRepository: CheckoutSessionRepository,
    private readonly orderRepository: OrderRepository,
    private readonly cartRepository: CartRepository,
    private readonly notificationDispatchService?: NotificationDispatchService
  ) {}

  /**
   * Process a Razorpay webhook event.
   * Signature verification should happen in the API route BEFORE calling this.
   */
  async execute(event: string, payload: any): Promise<void> {
    switch (event) {
      case "payment.authorized":
        await this.handlePaymentAuthorized(payload);
        break;
      case "payment.captured":
        await this.handlePaymentCaptured(payload);
        break;
      case "payment.failed":
        await this.handlePaymentFailed(payload);
        break;
      case "refund.processed":
        await this.handleRefundProcessed(payload);
        break;
      default:
        // Log unhandled webhook events but don't fail
        console.log(`[Webhook] Unhandled event type: ${event}`);
        break;
    }
  }

  /**
   * payment.authorized — log event, update status. No order creation yet.
   * Razorpay fires this before captured for certain payment methods (net banking, UPI).
   */
  private async handlePaymentAuthorized(payload: any): Promise<void> {
    const paymentEntity = payload.payment?.entity;
    if (!paymentEntity) return;

    const razorpayOrderId = paymentEntity.order_id;
    const razorpayPaymentId = paymentEntity.id;

    console.log(
      `[Webhook] payment.authorized: order=${razorpayOrderId}, payment=${razorpayPaymentId}`
    );

    try {
      await this.paymentRepository.markAuthorized(
        razorpayOrderId,
        razorpayPaymentId
      );
    } catch (err) {
      console.error("[Webhook] Failed to mark payment authorized:", err);
    }
  }

  /**
   * payment.captured — the main flow. Create orders, write ledger entries.
   */
  private async handlePaymentCaptured(payload: any): Promise<void> {
    const paymentEntity = payload.payment?.entity;
    if (!paymentEntity) return;

    const razorpayOrderId = paymentEntity.order_id;
    const razorpayPaymentId = paymentEntity.id;

    // 1. Idempotency check — already processed?
    const existingPayment =
      await this.paymentRepository.getByRazorpayPaymentId(razorpayPaymentId);
    if (existingPayment && existingPayment.status === "captured") {
      console.log(
        `[Webhook] payment.captured: already processed, skipping. payment=${razorpayPaymentId}`
      );
      return;
    }

    // 2. Mark payment as captured
    const payment = await this.paymentRepository.markCaptured(
      razorpayPaymentId,
      razorpayOrderId,
      "" // Signature is verified at webhook level, not per-payment
    );

    console.log(
      `[Webhook] payment.captured: order=${razorpayOrderId}, payment=${razorpayPaymentId}, amount=${payment.amountPaise}`
    );

    // 3. Call PlaceOrder to create orders from checkout session
    const placeOrder = new PlaceOrder(
      this.orderRepository,
      this.checkoutSessionRepository,
      this.cartRepository
    );

    try {
      const orders = await placeOrder.execute({
        checkoutSessionId: payment.checkoutSessionId,
        buyerId: payment.buyerId,
      });

      // 4. For each order, write ledger entries and link payment
      for (const order of orders) {
        // Link payment to order
        await this.paymentRepository.updateOrderId(payment.id, order.id);

        const totalMoney = Money.fromINR(order.totalPrice);
        const shippingMoney = Money.fromINR(order.shippingCost);
        const giftWrapMoney = Money.fromINR(order.giftWrapCost);
        const subtotalMoney = totalMoney.subtract(shippingMoney).subtract(giftWrapMoney);
        const commissionMoney = subtotalMoney.platformFee();
        const sellerEarningMoney = subtotalMoney.subtract(commissionMoney);

        const subtotalPaise = subtotalMoney.paise;
        const totalPaise = totalMoney.paise;
        const commissionPaise = commissionMoney.paise;
        const sellerEarningPaise = sellerEarningMoney.paise;

        // a. payment_received (full amount, buyer-side)
        await this.ledgerRepository.append({
          entryType: "payment_received",
          orderId: order.id,
          paymentId: payment.id,
          sellerId: null,
          buyerId: payment.buyerId,
          amountPaise: totalPaise,
          description: `Payment received for order ${order.id.slice(0, 8)}. Amount: ₹${(totalPaise / 100).toFixed(2)}`,
          metadata: {
            razorpayPaymentId,
            razorpayOrderId,
          },
        });

        // b. platform_commission (1% deduction)
        await this.ledgerRepository.append({
          entryType: "platform_commission",
          orderId: order.id,
          paymentId: payment.id,
          sellerId: order.sellerId,
          buyerId: null,
          amountPaise: -commissionPaise,
          description: `Platform commission (1%) for order ${order.id.slice(0, 8)}. Deducted: ₹${(commissionPaise / 100).toFixed(2)}`,
          metadata: null,
        });

        // c. seller_earning (subtotal - commission)
        await this.ledgerRepository.append({
          entryType: "seller_earning",
          orderId: order.id,
          paymentId: payment.id,
          sellerId: order.sellerId,
          buyerId: null,
          amountPaise: sellerEarningPaise,
          description: `Seller earning for order ${order.id.slice(0, 8)}. Credited: ₹${(sellerEarningPaise / 100).toFixed(2)}`,
          metadata: null,
        });

        // d. Dispatch email/in-app notifications if service available
        if (this.notificationDispatchService) {
          try {
            // Buyer confirmation email
            await this.notificationDispatchService.dispatch(
              payment.buyerId,
              "order_paid",
              "🎉 Order Confirmed!",
              `Thank you for your purchase! Your order #${order.id.slice(0, 8)} has been confirmed and placed with the artisan. Total: ₹${order.totalPrice.toFixed(2)}.`,
              `/orders/${order.id}`,
              { orderId: order.id, totalAmount: order.totalPrice }
            );

            // Seller new order notification email
            await this.notificationDispatchService.dispatch(
              order.sellerId,
              "order_placed",
              "🛍️ New Order Received!",
              `Great news! You have received a new order #${order.id.slice(0, 8)}. Please review and accept the order in your dashboard.`,
              `/dashboard/orders`,
              { orderId: order.id }
            );
          } catch (notifErr) {
            console.error("[Webhook] Failed to dispatch order notifications:", notifErr);
          }
        }
      }

      console.log(
        `[Webhook] payment.captured: ${orders.length} order(s) created, ledger entries written.`
      );
    } catch (err: any) {
      // If PlaceOrder fails (e.g. session already processed), log but don't throw
      // The payment is already captured on Razorpay's side
      console.error(
        `[Webhook] payment.captured: Failed to place orders: ${err.message}`
      );
    }
  }

  /**
   * payment.failed — mark payment as failed.
   * Also handles Razorpay order expiry (fires as payment.failed with reason "Payment expired").
   */
  private async handlePaymentFailed(payload: any): Promise<void> {
    const paymentEntity = payload.payment?.entity;
    if (!paymentEntity) return;

    const razorpayOrderId = paymentEntity.order_id;
    const reason =
      paymentEntity.error_description ||
      paymentEntity.error_reason ||
      "Payment failed";

    console.log(
      `[Webhook] payment.failed: order=${razorpayOrderId}, reason=${reason}`
    );

    // Detect expiry: Razorpay sends "Payment expired" or similar
    const isExpiry =
      reason.toLowerCase().includes("expired") ||
      reason.toLowerCase().includes("timed out");

    if (isExpiry) {
      // Find the payment and mark as expired for clearer tracking
      const payment =
        await this.paymentRepository.getByRazorpayOrderId(razorpayOrderId);
      if (payment) {
        await this.paymentRepository.markExpired(payment.id);
        console.log(
          `[Webhook] payment.failed: marked as expired, payment=${payment.id}`
        );
        return;
      }
    }

    await this.paymentRepository.markFailed(razorpayOrderId, reason);
  }

  /**
   * refund.processed — update payment status, write refund ledger entries.
   */
  private async handleRefundProcessed(payload: any): Promise<void> {
    const refundEntity = payload.refund?.entity;
    if (!refundEntity) return;

    const razorpayPaymentId = refundEntity.payment_id;
    const refundAmountPaise = refundEntity.amount;

    console.log(
      `[Webhook] refund.processed: payment=${razorpayPaymentId}, amount=${refundAmountPaise}`
    );

    // Find the payment
    const payment =
      await this.paymentRepository.getByRazorpayPaymentId(razorpayPaymentId);
    if (!payment) {
      console.error(
        `[Webhook] refund.processed: Payment not found for razorpay_payment_id=${razorpayPaymentId}`
      );
      return;
    }

    // Append refund ledger entries
    if (payment.orderId) {
      // refund_issued (platform-side, negative)
      await this.ledgerRepository.append({
        entryType: "refund_issued",
        orderId: payment.orderId,
        paymentId: payment.id,
        sellerId: null,
        buyerId: payment.buyerId,
        amountPaise: -refundAmountPaise,
        description: `Refund issued for order ${payment.orderId.slice(0, 8)}. Amount: ₹${(refundAmountPaise / 100).toFixed(2)}`,
        metadata: {
          razorpayRefundId: refundEntity.id,
          razorpayPaymentId,
        },
      });
    }

    console.log(
      `[Webhook] refund.processed: ledger entries written for payment=${payment.id}`
    );
  }
}
