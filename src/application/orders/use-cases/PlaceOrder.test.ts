import { describe, it, expect, vi, beforeEach } from "vitest";
import { PlaceOrder } from "./PlaceOrder";
import { OrderRepository } from "@/domain/orders/repositories/order-repository";
import { CheckoutSessionRepository } from "@/domain/cart/repositories/checkout-session-repository";
import { CartRepository } from "@/domain/cart/repositories/cart-repository";
import { ValidationError, NotFoundError } from "@/domain/shared/errors";
import { CheckoutSession } from "@/domain/cart/entities/checkout-session";
import { Order } from "@/domain/orders/entities/order";

describe("PlaceOrder UseCase", () => {
  let useCase: PlaceOrder;
  let mockOrderRepo: OrderRepository;
  let mockSessionRepo: CheckoutSessionRepository;
  let mockCartRepo: CartRepository;

  const mockSession: CheckoutSession = {
    id: "session-1",
    buyerId: "buyer-1",
    totalAmount: 1050,
    addressId: "address-1",
    giftOptions: null,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000), // future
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

  beforeEach(() => {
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
    mockSessionRepo = {
      createSession: vi.fn(),
      getSession: vi.fn(),
    };
    mockCartRepo = {
      getCart: vi.fn(),
      addToCart: vi.fn(),
      updateQuantity: vi.fn(),
      removeFromCart: vi.fn(),
      clearCart: vi.fn(),
    };
    useCase = new PlaceOrder(mockOrderRepo, mockSessionRepo, mockCartRepo);
  });

  it("should return existing orders if session is already processed", async () => {
    vi.mocked(mockOrderRepo.isSessionProcessed).mockResolvedValue(true);
    vi.mocked(mockOrderRepo.getOrdersBySessionId).mockResolvedValue([{ id: "order-1" } as unknown as Order]);

    const result = await useCase.execute({ checkoutSessionId: "session-1", buyerId: "buyer-1" });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("order-1");
  });

  it("should throw NotFoundError if session does not exist", async () => {
    vi.mocked(mockOrderRepo.isSessionProcessed).mockResolvedValue(false);
    vi.mocked(mockSessionRepo.getSession).mockResolvedValue(null);

    await expect(
      useCase.execute({ checkoutSessionId: "session-1", buyerId: "buyer-1" })
    ).rejects.toThrow(NotFoundError);
  });

  it("should throw ValidationError if session has expired", async () => {
    const expiredSession = {
      ...mockSession,
      expiresAt: new Date(Date.now() - 5000), // expired
    };
    vi.mocked(mockOrderRepo.isSessionProcessed).mockResolvedValue(false);
    vi.mocked(mockSessionRepo.getSession).mockResolvedValue(expiredSession);

    await expect(
      useCase.execute({ checkoutSessionId: "session-1", buyerId: "buyer-1" })
    ).rejects.toThrow(ValidationError);
  });

  it("should place order and clear cart successfully if session is valid", async () => {
    const mockCreatedOrder: Order = {
      id: "order-1",
      buyerId: "buyer-1",
      sellerId: "seller-1",
      status: "paid",
      totalPrice: 1050,
      shippingCost: 50,
      giftWrapCost: 0,
      platformFee: 10,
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

    vi.mocked(mockOrderRepo.isSessionProcessed).mockResolvedValue(false);
    vi.mocked(mockSessionRepo.getSession).mockResolvedValue(mockSession);
    vi.mocked(mockOrderRepo.createOrder).mockResolvedValue(mockCreatedOrder);

    const result = await useCase.execute({ checkoutSessionId: "session-1", buyerId: "buyer-1" });

    expect(result).toEqual([mockCreatedOrder]);
    expect(mockOrderRepo.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        buyerId: "buyer-1",
        sellerId: "seller-1",
        totalPrice: 1050,
        shippingCost: 50,
        platformFee: 10,
      }),
      expect.arrayContaining([
        expect.objectContaining({
          productId: "product-1",
          quantity: 2,
          unitPrice: 500,
        }),
      ])
    );
    expect(mockCartRepo.clearCart).toHaveBeenCalledWith("buyer-1");
  });
});
