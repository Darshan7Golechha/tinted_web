import { describe, it, expect, vi, beforeEach } from "vitest";
import { HandlePaymentWebhook } from "./HandlePaymentWebhook";
import { PaymentRepository } from "@/domain/payments/repositories/PaymentRepository";
import { LedgerRepository } from "@/domain/payments/repositories/LedgerRepository";
import { CheckoutSessionRepository } from "@/domain/cart/repositories/checkout-session-repository";
import { OrderRepository } from "@/domain/orders/repositories/order-repository";
import { CartRepository } from "@/domain/cart/repositories/cart-repository";
import { Payment } from "@/domain/payments/entities/Payment";
import { Order } from "@/domain/orders/entities/order";
import { CheckoutSession } from "@/domain/cart/entities/checkout-session";

// Mock PlaceOrder usecase
const mockPlaceOrderExecute = vi.fn();
vi.mock("@/application/orders/use-cases/PlaceOrder", () => {
  return {
    PlaceOrder: vi.fn().mockImplementation(() => {
      return {
        execute: mockPlaceOrderExecute,
      };
    }),
  };
});

describe("HandlePaymentWebhook UseCase", () => {
  let useCase: HandlePaymentWebhook;
  let mockPaymentRepo: PaymentRepository;
  let mockLedgerRepo: LedgerRepository;
  let mockSessionRepo: CheckoutSessionRepository;
  let mockOrderRepo: OrderRepository;
  let mockCartRepo: CartRepository;

  const mockPayment: Payment = {
    id: "payment-1",
    orderId: null,
    checkoutSessionId: "session-1",
    buyerId: "buyer-1",
    razorpayOrderId: "rzp-order-123",
    razorpayPaymentId: "pay-123",
    razorpaySignature: null,
    amountPaise: 105000,
    currency: "INR",
    status: "created",
    failureReason: null,
    capturedAt: null,
    expiresAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockOrder: Order = {
    id: "order-1",
    buyerId: "buyer-1",
    sellerId: "seller-1",
    status: "paid",
    totalPrice: 10.5, // 10.5 total: 10 subtotal, 0.5 shipping
    shippingCost: 0.5,
    giftWrapCost: 0,
    platformFee: 0.1,
    giftMessage: null,
    noteToSeller: null,
    addressId: "address-1",
    checkoutSessionId: "session-1",
    trackingUrl: null,
    trackingId: null,
    estimatedDeliveryDate: null,
    cancelledAt: null,
    cancellationReason: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    vi.clearAllMocks();

    mockPaymentRepo = {
      createPaymentRecord: vi.fn(),
      getByRazorpayOrderId: vi.fn().mockResolvedValue(mockPayment),
      getByRazorpayPaymentId: vi.fn().mockResolvedValue(null),
      getActivePaymentForSession: vi.fn(),
      markAuthorized: vi.fn(),
      markCaptured: vi.fn().mockResolvedValue({ ...mockPayment, status: "captured" }),
      markFailed: vi.fn(),
      markExpired: vi.fn(),
      updateOrderId: vi.fn(),
    };

    mockLedgerRepo = {
      append: vi.fn().mockResolvedValue({} as unknown as import("@/domain/payments/entities/LedgerEntry").LedgerEntry),
      getEntriesForOrder: vi.fn(),
      getEntriesForSeller: vi.fn(),
      getRunningBalance: vi.fn(),
    };

    mockSessionRepo = {
      createSession: vi.fn(),
      getSession: vi.fn(),
    };

    mockOrderRepo = {
      createOrder: vi.fn(),
      getOrderById: vi.fn(),
      getOrdersForBuyer: vi.fn(),
      getOrdersForSeller: vi.fn(),
      updateOrderStatus: vi.fn(),
      cancelOrder: vi.fn(),
      isSessionProcessed: vi.fn(),
      getOrdersBySessionId: vi.fn(),
      getDeliveredOrdersOlderThan: vi.fn(),
      getExpiredUnpaidCustomOrders: vi.fn(),
    };

    mockCartRepo = {
      getCart: vi.fn(),
      addToCart: vi.fn(),
      updateQuantity: vi.fn(),
      removeFromCart: vi.fn(),
      clearCart: vi.fn(),
    };

    useCase = new HandlePaymentWebhook(
      mockPaymentRepo,
      mockLedgerRepo,
      mockSessionRepo,
      mockOrderRepo,
      mockCartRepo
    );
  });

  it("should process payment.authorized by marking the payment record authorized", async () => {
    const payload = {
      payment: {
        entity: {
          order_id: "rzp-order-123",
          id: "pay-123",
        },
      },
    };

    await useCase.execute("payment.authorized", payload);

    expect(mockPaymentRepo.markAuthorized).toHaveBeenCalledWith(
      "rzp-order-123",
      "pay-123"
    );
  });

  it("should process payment.captured, place orders, update order IDs, and append ledger entries", async () => {
    const payload = {
      payment: {
        entity: {
          order_id: "rzp-order-123",
          id: "pay-123",
        },
      },
    };

    mockPlaceOrderExecute.mockResolvedValueOnce([mockOrder]);

    await useCase.execute("payment.captured", payload);

    expect(mockPaymentRepo.markCaptured).toHaveBeenCalledWith(
      "pay-123",
      "rzp-order-123",
      ""
    );
    expect(mockPlaceOrderExecute).toHaveBeenCalledWith({
      checkoutSessionId: "session-1",
      buyerId: "buyer-1",
    });
    expect(mockPaymentRepo.updateOrderId).toHaveBeenCalledWith("payment-1", "order-1");

    // Expect 3 ledger entries: payment_received, platform_commission, seller_earning
    expect(mockLedgerRepo.append).toHaveBeenCalledTimes(3);

    // Verify first entry (payment_received)
    expect(mockLedgerRepo.append).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        entryType: "payment_received",
        orderId: "order-1",
        paymentId: "payment-1",
        buyerId: "buyer-1",
        amountPaise: 1050, // 10.5 * 100
      })
    );

    // Verify second entry (platform_commission)
    expect(mockLedgerRepo.append).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        entryType: "platform_commission",
        orderId: "order-1",
        paymentId: "payment-1",
        sellerId: "seller-1",
        amountPaise: -10, // 1% of 10.0 subtotal = 0.10 => 10 paise
      })
    );

    // Verify third entry (seller_earning)
    expect(mockLedgerRepo.append).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({
        entryType: "seller_earning",
        orderId: "order-1",
        paymentId: "payment-1",
        sellerId: "seller-1",
        amountPaise: 990, // 1000 subtotal - 10 commission = 990 paise
      })
    );
  });

  it("should perform idempotency check for payment.captured and skip if already captured", async () => {
    const payload = {
      payment: {
        entity: {
          order_id: "rzp-order-123",
          id: "pay-123",
        },
      },
    };

    vi.mocked(mockPaymentRepo.getByRazorpayPaymentId).mockResolvedValueOnce({
      ...mockPayment,
      status: "captured",
    });

    await useCase.execute("payment.captured", payload);

    expect(mockPaymentRepo.markCaptured).not.toHaveBeenCalled();
    expect(mockPlaceOrderExecute).not.toHaveBeenCalled();
  });

  it("should process payment.failed by marking payment failed", async () => {
    const payload = {
      payment: {
        entity: {
          order_id: "rzp-order-123",
          error_description: "Card declined",
        },
      },
    };

    await useCase.execute("payment.failed", payload);

    expect(mockPaymentRepo.markFailed).toHaveBeenCalledWith(
      "rzp-order-123",
      "Card declined"
    );
  });

  it("should process payment.failed with expiry error by marking payment expired", async () => {
    const payload = {
      payment: {
        entity: {
          order_id: "rzp-order-123",
          error_description: "Payment expired on Razorpay",
        },
      },
    };

    await useCase.execute("payment.failed", payload);

    expect(mockPaymentRepo.markExpired).toHaveBeenCalledWith("payment-1");
    expect(mockPaymentRepo.markFailed).not.toHaveBeenCalled();
  });

  it("should process refund.processed by appending refund_issued ledger entry", async () => {
    const payload = {
      refund: {
        entity: {
          payment_id: "pay-123",
          amount: 500, // ₹5.00
          id: "ref-123",
        },
      },
    };

    const mockPaymentWithOrder = {
      ...mockPayment,
      orderId: "order-1",
    };
    vi.mocked(mockPaymentRepo.getByRazorpayPaymentId).mockResolvedValueOnce(mockPaymentWithOrder);

    await useCase.execute("refund.processed", payload);

    expect(mockLedgerRepo.append).toHaveBeenCalledTimes(1);
    expect(mockLedgerRepo.append).toHaveBeenCalledWith(
      expect.objectContaining({
        entryType: "refund_issued",
        orderId: "order-1",
        paymentId: "payment-1",
        amountPaise: -500,
      })
    );
  });
});
