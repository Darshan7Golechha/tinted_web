import { describe, it, expect, vi, beforeEach } from "vitest";
import { CreatePaymentOrder } from "./CreatePaymentOrder";
import { PaymentRepository } from "@/domain/payments/repositories/PaymentRepository";
import { CheckoutSessionRepository } from "@/domain/cart/repositories/checkout-session-repository";
import { ValidationError, NotFoundError } from "@/domain/shared/errors";
import { CheckoutSession } from "@/domain/cart/entities/checkout-session";
import { Payment } from "@/domain/payments/entities/Payment";

// Mock razorpay-client
vi.mock("@/infrastructure/payments/razorpay-client", () => ({
  createRazorpayOrder: vi.fn().mockResolvedValue({ id: "rzp-order-123" }),
}));

describe("CreatePaymentOrder UseCase", () => {
  let useCase: CreatePaymentOrder;
  let mockPaymentRepo: PaymentRepository;
  let mockSessionRepo: CheckoutSessionRepository;

  const mockSession: CheckoutSession = {
    id: "session-1",
    buyerId: "buyer-1",
    totalAmount: 1050,
    addressId: "address-1",
    giftOptions: null,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes in future
    createdAt: new Date(),
    cartSnapshot: {
      totalAmount: 1050,
      platformFee: 10,
      sellerGroups: [
        {
          sellerId: "seller-1",
          storeName: "Artisan Store",
          storeSlug: "artisan",
          items: [
            {
              productId: "product-1",
              variantId: null,
              title: "Product 1",
              quantity: 2,
              price: 500,
            },
          ],
          subtotal: 1000,
          shippingCost: 50,
          giftWrapCost: 0,
          total: 1050,
          giftOptions: {
            giftMessage: null,
            giftWrapping: false,
            noteToSeller: null,
          },
        },
      ],
    },
  };

  const mockPayment: Payment = {
    id: "payment-1",
    orderId: null,
    checkoutSessionId: "session-1",
    buyerId: "buyer-1",
    razorpayOrderId: "rzp-order-123",
    razorpayPaymentId: null,
    razorpaySignature: null,
    amountPaise: 105000,
    currency: "INR",
    status: "created",
    failureReason: null,
    capturedAt: null,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    process.env.RAZORPAY_KEY_ID = "rzp_test_key";
    mockPaymentRepo = {
      createPaymentRecord: vi.fn().mockResolvedValue(mockPayment),
      getByRazorpayOrderId: vi.fn(),
      getByRazorpayPaymentId: vi.fn(),
      getActivePaymentForSession: vi.fn().mockResolvedValue(null),
      markAuthorized: vi.fn(),
      markCaptured: vi.fn(),
      markFailed: vi.fn(),
      markExpired: vi.fn(),
      updateOrderId: vi.fn(),
    };
    mockSessionRepo = {
      createSession: vi.fn(),
      getSession: vi.fn().mockResolvedValue(mockSession),
    };
    useCase = new CreatePaymentOrder(mockPaymentRepo, mockSessionRepo);
  });

  it("should create a Razorpay order and save a payment record successfully", async () => {
    const result = await useCase.execute({
      checkoutSessionId: "session-1",
      buyerId: "buyer-1",
    });

    expect(result).toEqual({
      razorpayOrderId: "rzp-order-123",
      amountPaise: 105000,
      currency: "INR",
      keyId: "rzp_test_key",
    });
    expect(mockPaymentRepo.createPaymentRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        checkoutSessionId: "session-1",
        buyerId: "buyer-1",
        razorpayOrderId: "rzp-order-123",
        amountPaise: 105000,
      })
    );
  });

  it("should throw NotFoundError if checkout session is not found", async () => {
    vi.mocked(mockSessionRepo.getSession).mockResolvedValueOnce(null);

    await expect(
      useCase.execute({ checkoutSessionId: "invalid", buyerId: "buyer-1" })
    ).rejects.toThrow(NotFoundError);
  });

  it("should throw ValidationError if buyerId mismatch", async () => {
    await expect(
      useCase.execute({ checkoutSessionId: "session-1", buyerId: "different-buyer" })
    ).rejects.toThrow(ValidationError);
  });

  it("should throw ValidationError if checkout session has expired", async () => {
    const expiredSession = {
      ...mockSession,
      expiresAt: new Date(Date.now() - 1000), // past
    };
    vi.mocked(mockSessionRepo.getSession).mockResolvedValueOnce(expiredSession);

    await expect(
      useCase.execute({ checkoutSessionId: "session-1", buyerId: "buyer-1" })
    ).rejects.toThrow(ValidationError);
  });

  it("should return existing active payment if it is still valid", async () => {
    vi.mocked(mockPaymentRepo.getActivePaymentForSession).mockResolvedValueOnce(mockPayment);

    const result = await useCase.execute({
      checkoutSessionId: "session-1",
      buyerId: "buyer-1",
    });

    expect(result).toEqual({
      razorpayOrderId: "rzp-order-123",
      amountPaise: 105000,
      currency: "INR",
      keyId: "rzp_test_key",
    });
    expect(mockPaymentRepo.createPaymentRecord).not.toHaveBeenCalled();
  });

  it("should mark existing payment as expired and create a new one if it is expired", async () => {
    const expiredPayment = {
      ...mockPayment,
      expiresAt: new Date(Date.now() - 1000),
    };
    vi.mocked(mockPaymentRepo.getActivePaymentForSession).mockResolvedValueOnce(expiredPayment);

    const result = await useCase.execute({
      checkoutSessionId: "session-1",
      buyerId: "buyer-1",
    });

    expect(mockPaymentRepo.markExpired).toHaveBeenCalledWith(expiredPayment.id);
    expect(mockPaymentRepo.createPaymentRecord).toHaveBeenCalled();
    expect(result.razorpayOrderId).toBe("rzp-order-123");
  });

  it("should throw ValidationError if price tampering/mismatch detected", async () => {
    const tamperedSession = {
      ...mockSession,
      totalAmount: 900, // cart says 1050, session says 900
    };
    vi.mocked(mockSessionRepo.getSession).mockResolvedValueOnce(tamperedSession);

    await expect(
      useCase.execute({ checkoutSessionId: "session-1", buyerId: "buyer-1" })
    ).rejects.toThrow(ValidationError);
  });
});
