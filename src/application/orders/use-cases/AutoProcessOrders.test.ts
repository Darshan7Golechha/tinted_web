import { describe, it, expect, vi, beforeEach } from "vitest";
import { AutoProcessOrders } from "./AutoProcessOrders";
import { OrderRepository } from "@/domain/orders/repositories/order-repository";
import { Order } from "@/domain/orders/entities/order";

describe("AutoProcessOrders UseCase", () => {
  let useCase: AutoProcessOrders;
  let mockOrderRepo: OrderRepository;

  const mockDeliveredOrder: Order = {
    id: "order-completed-1",
    buyerId: "buyer-1",
    sellerId: "seller-1",
    status: "delivered",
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
    updatedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000), // 8 days ago
  };

  const mockAcceptedOrder: Order = {
    id: "order-cancelled-1",
    buyerId: "buyer-2",
    sellerId: "seller-2",
    status: "accepted",
    totalPrice: 2000,
    shippingCost: 0,
    giftWrapCost: 0,
    platformFee: 20,
    giftMessage: null,
    noteToSeller: null,
    addressId: "address-2",
    checkoutSessionId: "session-2",
    trackingUrl: null,
    trackingId: null,
    estimatedDeliveryDate: null,
    cancelledAt: null,
    cancellationReason: null,
    createdAt: new Date(),
    updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days (72h) ago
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
    useCase = new AutoProcessOrders(mockOrderRepo);
  });

  it("should process delivered completions and unpaid custom cancellations successfully", async () => {
    vi.mocked(mockOrderRepo.getDeliveredOrdersOlderThan).mockResolvedValue([mockDeliveredOrder]);
    vi.mocked(mockOrderRepo.getExpiredUnpaidCustomOrders).mockResolvedValue([mockAcceptedOrder]);

    const result = await useCase.execute();

    expect(result.completedCount).toBe(1);
    expect(result.cancelledCount).toBe(1);

    expect(mockOrderRepo.updateOrderStatus).toHaveBeenCalledWith(
      "order-completed-1",
      "completed",
      "system",
      "delivered"
    );

    expect(mockOrderRepo.cancelOrder).toHaveBeenCalledWith(
      "order-cancelled-1",
      expect.stringContaining("Expired unpaid custom order"),
      expect.any(Date)
    );
    expect(mockOrderRepo.updateOrderStatus).toHaveBeenCalledWith(
      "order-cancelled-1",
      "cancelled",
      "system",
      "accepted"
    );
  });
});
