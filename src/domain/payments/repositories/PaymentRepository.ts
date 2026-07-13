import { Payment } from "../entities/Payment";

export interface PaymentRepository {
  /** Insert a new payment record with status 'created'. */
  createPaymentRecord(params: {
    checkoutSessionId: string;
    buyerId: string;
    razorpayOrderId: string;
    amountPaise: number;
    currency: string;
    expiresAt: Date | null;
  }): Promise<Payment>;

  /** Find payment by Razorpay order ID. */
  getByRazorpayOrderId(razorpayOrderId: string): Promise<Payment | null>;

  /** Find payment by Razorpay payment ID. */
  getByRazorpayPaymentId(razorpayPaymentId: string): Promise<Payment | null>;

  /** Find an active (created/authorized) payment for a checkout session. */
  getActivePaymentForSession(checkoutSessionId: string): Promise<Payment | null>;

  /** Mark payment as authorized (no order creation yet). */
  markAuthorized(razorpayOrderId: string, razorpayPaymentId: string): Promise<void>;

  /** Mark payment as captured after successful payment. */
  markCaptured(
    razorpayPaymentId: string,
    razorpayOrderId: string,
    signature: string
  ): Promise<Payment>;

  /** Mark payment as failed with a reason. */
  markFailed(razorpayOrderId: string, reason: string): Promise<void>;

  /** Mark payment as expired. */
  markExpired(paymentId: string): Promise<void>;

  /** Associate an order_id with a payment after order creation. */
  updateOrderId(paymentId: string, orderId: string): Promise<void>;
}
