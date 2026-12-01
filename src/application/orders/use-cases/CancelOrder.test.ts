import { describe, it, expect, vi, beforeEach } from "vitest";
import { CancelOrder } from "./CancelOrder";
import { OrderRepository } from "@/domain/orders/repositories/order-repository";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";
import { Order } from "@/domain/orders/entities/order";

describe("CancelOrder UseCase", () => {
  let useCase: CancelOrder;
  let mockOrderRepo: OrderRepository;

  const mockOrder: Order = {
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
    useCase = new CancelOrder(mockOrderRepo);
  });

  it("should throw NotFoundError if order does not exist", async () => {
    vi.mocked(mockOrderRepo.getOrderById).mockResolvedValue(null);

    await expect(
      useCase.execute({
        orderId: "order-1",
        buyerId: "buyer-1",
        reason: "No longer needed",
      })
    ).rejects.toThrow(NotFoundError);
  });

  it("should throw ForbiddenError if buyer doesn't own the order", async () => {
    vi.mocked(mockOrderRepo.getOrderById).mockResolvedValue(mockOrder);

    await expect(
      useCase.execute({
        orderId: "order-1",
        buyerId: "buyer-2", // wrong buyer
        reason: "No longer needed",
      })
    ).rejects.toThrow(ForbiddenError);
  });

  it("should throw ValidationError if order status is not paid or accepted", async () => {
    const shippedOrder = { ...mockOrder, status: "shipped" as const };
    vi.mocked(mockOrderRepo.getOrderById).mockResolvedValue(shippedOrder);

    await expect(
      useCase.execute({
        orderId: "order-1",
        buyerId: "buyer-1",
        reason: "No longer needed",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should throw ValidationError if order is past 2-hour window", async () => {
    const oldOrder = {
      ...mockOrder,
      createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000), // 3 hours ago
    };
    vi.mocked(mockOrderRepo.getOrderById).mockResolvedValue(oldOrder);

    await expect(
      useCase.execute({
        orderId: "order-1",
        buyerId: "buyer-1",
        reason: "No longer needed",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should cancel order successfully within 2-hour window", async () => {
    vi.mocked(mockOrderRepo.getOrderById).mockResolvedValue(mockOrder);

    await useCase.execute({
      orderId: "order-1",
      buyerId: "buyer-1",
      reason: "No longer needed",
    });

    expect(mockOrderRepo.cancelOrder).toHaveBeenCalledWith(
      "order-1",
      "No longer needed",
      expect.any(Date)
    );
    expect(mockOrderRepo.updateOrderStatus).toHaveBeenCalledWith(
      "order-1",
      "cancelled",
      "buyer-1",
      "paid"
    );
  });
});
