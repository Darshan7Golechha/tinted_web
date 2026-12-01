import { PaymentRepository } from "@/domain/payments/repositories/PaymentRepository";
import { CheckoutSessionRepository } from "@/domain/cart/repositories/checkout-session-repository";
import { Payment } from "@/domain/payments/entities/Payment";
import { ValidationError, NotFoundError } from "@/domain/shared/errors";
import { createRazorpayOrder } from "@/infrastructure/payments/razorpay-client";
import { Money } from "@/domain/shared/value-objects/money";

export interface CreatePaymentOrderInput {
  checkoutSessionId: string;
  buyerId: string;
}

export interface CreatePaymentOrderOutput {
  razorpayOrderId: string;
  amountPaise: number;
  currency: string;
  keyId: string;
}

export class CreatePaymentOrder {
  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly checkoutSessionRepository: CheckoutSessionRepository
  ) {}

  async execute(input: CreatePaymentOrderInput): Promise<CreatePaymentOrderOutput> {
    const { checkoutSessionId, buyerId } = input;

    // 1. Fetch checkout session — validate not expired, buyer matches
    const session = await this.checkoutSessionRepository.getSession(checkoutSessionId);
    if (!session) {
      throw new NotFoundError("Checkout session not found.");
    }

    if (session.buyerId !== buyerId) {
      throw new ValidationError("Unauthorized checkout session.");
    }

    if (new Date() > session.expiresAt) {
      throw new ValidationError("Checkout session has expired. Please start a new checkout.");
    }

    // 2. Check for existing active payment for this session
    const existingPayment = await this.paymentRepository.getActivePaymentForSession(checkoutSessionId);

    if (existingPayment) {
      // If existing payment is expired, mark it and create a new one
      if (existingPayment.expiresAt && new Date() > existingPayment.expiresAt) {
        await this.paymentRepository.markExpired(existingPayment.id);
      } else {
        // Return existing active payment (prevents duplicate Razorpay orders)
        return {
          razorpayOrderId: existingPayment.razorpayOrderId,
          amountPaise: existingPayment.amountPaise,
          currency: existingPayment.currency,
          keyId: process.env.RAZORPAY_KEY_ID!,
        };
      }
    }

    // 3. Re-compute total server-side from cart snapshot (prevents price tampering)
    const snapshot = session.cartSnapshot;
    if (!snapshot || !snapshot.sellerGroups || snapshot.sellerGroups.length === 0) {
      throw new ValidationError("Invalid checkout session: empty cart snapshot.");
    }

    let computedTotalMoney = Money.fromINR(0);
    for (const group of snapshot.sellerGroups) {
      computedTotalMoney = computedTotalMoney.add(Money.fromINR(group.total));
    }

    const sessionTotalMoney = Money.fromINR(session.totalAmount);
    if (!computedTotalMoney.equals(sessionTotalMoney)) {
      throw new ValidationError(
        "Price mismatch detected. Cart total does not match session total. Please restart checkout."
      );
    }

    // 4. Compute remaining seconds until session expiry for Razorpay order
    const remainingMs = session.expiresAt.getTime() - Date.now();
    const remainingSecs = Math.floor(remainingMs / 1000);

    // Convert to paise (integer)
    const amountPaise = computedTotalMoney.paise;

    // 5. Create Razorpay order with expiry synced to checkout session
    const razorpayOrder = await createRazorpayOrder(
      amountPaise,
      checkoutSessionId,
      remainingSecs
    );

    // 6. Insert payment record
    await this.paymentRepository.createPaymentRecord({
      checkoutSessionId,
      buyerId,
      razorpayOrderId: razorpayOrder.id,
      amountPaise,
      currency: "INR",
      expiresAt: session.expiresAt,
    });

    // 7. Return payment details (never returns key_secret)
    return {
      razorpayOrderId: razorpayOrder.id,
      amountPaise,
      currency: "INR",
      keyId: process.env.RAZORPAY_KEY_ID!,
    };
  }
}
