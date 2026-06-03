import { CheckoutSession } from "../entities/checkout-session";

export interface CheckoutSessionRepository {
  createSession(
    buyerId: string,
    cartSnapshot: any,
    totalAmount: number,
    addressId: string | null,
    giftOptions: any | null,
    expiresAt: Date
  ): Promise<CheckoutSession>;
  getSession(sessionId: string): Promise<CheckoutSession | null>;
}
