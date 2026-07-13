export type PaymentStatus =
  | "created"
  | "authorized"
  | "captured"
  | "failed"
  | "expired"
  | "refunded"
  | "partially_refunded";

export interface Payment {
  id: string;
  orderId: string | null;
  checkoutSessionId: string;
  buyerId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  razorpaySignature: string | null;
  amountPaise: number;
  currency: string;
  status: PaymentStatus;
  failureReason: string | null;
  capturedAt: Date | null;
  expiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
