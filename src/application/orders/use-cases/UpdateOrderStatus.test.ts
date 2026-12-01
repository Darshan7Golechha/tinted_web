import { describe, it, expect, vi, beforeEach } from "vitest";
import { UpdateOrderStatus } from "./UpdateOrderStatus";
import { OrderRepository } from "@/domain/orders/repositories/order-repository";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";
import { Order } from "@/domain/orders/entities/order";

describe("UpdateOrderStatus UseCase", () => {
  let useCase: UpdateOrderStatus;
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
    useCase = new UpdateOrderStatus(mockOrderRepo);
  });

  it("should throw NotFoundError if order does not exist", async () => {
    vi.mocked(mockOrderRepo.getOrderById).mockResolvedValue(null);

    await expect(
      useCase.execute({
        orderId: "order-1",
        requestedStatus: "processing",
        userId: "seller-1",
        userRole: "seller",
      })
    ).rejects.toThrow(NotFoundError);
  });

  it("should throw ForbiddenError if user is seller but doesn't own the order", async () => {
    vi.mocked(mockOrderRepo.getOrderById).mockResolvedValue(mockOrder);

    await expect(
      useCase.execute({
        orderId: "order-1",
        requestedStatus: "processing",
        userId: "seller-2", // wrong seller
        userRole: "seller",
      })
    ).rejects.toThrow(ForbiddenError);
  });

  it("should allow seller to transition paid to processing", async () => {
    vi.mocked(mockOrderRepo.getOrderById).mockResolvedValue(mockOrder);

    await useCase.execute({
      orderId: "order-1",
      requestedStatus: "processing",
      userId: "seller-1",
      userRole: "seller",
    });

    expect(mockOrderRepo.updateOrderStatus).toHaveBeenCalledWith(
      "order-1",
      "processing",
      "seller-1",
      "paid",
      undefined,
      undefined,
      undefined
    );
  });

  it("should enforce tracking URL or ID when transitioning to shipped", async () => {
    const processingOrder = { ...mockOrder, status: "processing" as const };
    vi.mocked(mockOrderRepo.getOrderById).mockResolvedValue(processingOrder);

    await expect(
      useCase.execute({
        orderId: "order-1",
        requestedStatus: "shipped",
        userId: "seller-1",
        userRole: "seller",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should allow seller to transition processing to shipped with tracking URL", async () => {
    const processingOrder = { ...mockOrder, status: "processing" as const };
    vi.mocked(mockOrderRepo.getOrderById).mockResolvedValue(processingOrder);

    await useCase.execute({
      orderId: "order-1",
      requestedStatus: "shipped",
      userId: "seller-1",
      userRole: "seller",
      trackingUrl: "https://track.url",
    });

    expect(mockOrderRepo.updateOrderStatus).toHaveBeenCalledWith(
      "order-1",
      "shipped",
      "seller-1",
      "processing",
      "https://track.url",
      undefined,
      undefined
    );
  });

  it("should allow buyer to mark shipped order as delivered", async () => {
    const shippedOrder = { ...mockOrder, status: "shipped" as const };
    vi.mocked(mockOrderRepo.getOrderById).mockResolvedValue(shippedOrder);

    await useCase.execute({
      orderId: "order-1",
      requestedStatus: "delivered",
      userId: "buyer-1",
      userRole: "buyer",
    });

    expect(mockOrderRepo.updateOrderStatus).toHaveBeenCalledWith(
      "order-1",
      "delivered",
      "buyer-1",
      "shipped",
      undefined,
      undefined,
      undefined
    );
  });
});
