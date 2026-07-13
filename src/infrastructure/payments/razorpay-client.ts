import Razorpay from "razorpay";
import crypto from "crypto";

/**
 * Razorpay SDK client — thin wrapper.
 * Uses server-only environment variables. NEVER expose key_secret to the client.
 */

let razorpayInstance: Razorpay | null = null;

function getRazorpay(): Razorpay {
  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID!,
      key_secret: process.env.RAZORPAY_KEY_SECRET!,
    });
  }
  return razorpayInstance;
}

/**
 * Create a Razorpay order.
 * @param amountPaise - Amount in paise (e.g. 100000 = ₹1,000)
 * @param receiptId - Unique receipt ID (checkout session ID)
 * @param expirySecs - Optional expiry in seconds (synced to checkout session expiry)
 */
export async function createRazorpayOrder(
  amountPaise: number,
  receiptId: string,
  expirySecs?: number
) {
  const razorpay = getRazorpay();

  const orderConfig: any = {
    amount: amountPaise,
    currency: "INR",
    receipt: receiptId,
  };

  return razorpay.orders.create(orderConfig);
}

/**
 * Initiate a refund for a captured payment.
 */
export async function initiateRefund(
  paymentId: string,
  amountPaise: number,
  notes: Record<string, string>
) {
  const razorpay = getRazorpay();
  return razorpay.payments.refund(paymentId, {
    amount: amountPaise,
    notes,
    speed: "optimum",
  });
}

/**
 * Verify the payment signature returned by Razorpay checkout.
 * Uses timing-safe comparison to prevent timing attacks.
 */
export function verifyPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const body = `${params.razorpayOrderId}|${params.razorpayPaymentId}`;
  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
    .update(body)
    .digest("hex");

  try {
    return crypto.timingSafeEqual(
      Buffer.from(expectedSignature),
      Buffer.from(params.razorpaySignature)
    );
  } catch {
    return false;
  }
}

/**
 * Verify the webhook signature sent by Razorpay in the X-Razorpay-Signature header.
 * Uses timing-safe comparison to prevent timing attacks.
 */
export function verifyWebhookSignature(
  body: string,
  signature: string
): boolean {
  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET!)
    .update(body)
    .digest("hex");

  try {
    return crypto.timingSafeEqual(
      Buffer.from(expectedSignature),
      Buffer.from(signature)
    );
  } catch {
    return false;
  }
}
