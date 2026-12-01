import { describe, it, expect, vi, beforeEach } from "vitest";
import { SubmitReturnRequest, SubmitReturnRequestInput } from "./SubmitReturnRequest";
import { ReturnRepository } from "@/domain/returns/repositories/return-repository";
import { OrderRepository } from "@/domain/orders/repositories/order-repository";
import { ReturnRequest } from "@/domain/returns/entities/return-request";
import { Order } from "@/domain/orders/entities/order";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";

describe("SubmitReturnRequest UseCase", () => {
  let returnRepository: ReturnRepository;
  let orderRepository: OrderRepository;
  let useCase: SubmitReturnRequest;

  const mockReturnRequest = new ReturnRequest(
    "request-1",
    "order-1",
    "buyer-1",
    "seller-1",
    "damaged",
    ["img1.png"],
    "evidence description",
    "pending",
    null,
    new Date(),
    new Date()
  );

  const mockOrder: Order = {
    id: "order-1",
    buyerId: "buyer-1",
    sellerId: "seller-1",
    totalPrice: 1000,
    shippingCost: 50,
    giftWrapCost: 0,
    platformFee: 50,
    giftMessage: null,
    noteToSeller: null,
    status: "delivered",
    addressId: null,
    checkoutSessionId: null,
    trackingUrl: null,
    trackingId: null,
    estimatedDeliveryDate: null,
    cancelledAt: null,
    cancellationReason: null,
    createdAt: new Date(), // createdAt
    updatedAt: new Date()  // updatedAt
  };

  beforeEach(() => {
    returnRepository = {
      createReturnRequest: vi.fn().mockResolvedValue(mockReturnRequest),
      getReturnRequestById: vi.fn(),
      getReturnRequestByOrderId: vi.fn().mockResolvedValue(null),
      updateReturnRequestStatus: vi.fn(),
    };

    orderRepository = {
      createOrder: vi.fn(),
      getOrderById: vi.fn().mockResolvedValue(mockOrder),
      getOrdersForBuyer: vi.fn(),
      getOrdersForSeller: vi.fn(),
      updateOrderStatus: vi.fn(),
      cancelOrder: vi.fn(),
      isSessionProcessed: vi.fn(),
      getOrdersBySessionId: vi.fn(),
      getDeliveredOrdersOlderThan: vi.fn(),
      getExpiredUnpaidCustomOrders: vi.fn(),
    };

    useCase = new SubmitReturnRequest(returnRepository, orderRepository);
  });

  it("should submit return request successfully under valid conditions", async () => {
    const input: SubmitReturnRequestInput = {
      orderId: "order-1",
      buyerId: "buyer-1",
      reason: "damaged",
      images: ["image.jpg"],
      description: "it arrived broken",
    };

    const result = await useCase.execute(input);

    expect(result).toBeDefined();
    expect(returnRepository.createReturnRequest).toHaveBeenCalledWith({
      orderId: "order-1",
      buyerId: "buyer-1",
      sellerId: "seller-1",
      reason: "damaged",
      images: ["image.jpg"],
      description: "it arrived broken",
    });
    expect(orderRepository.updateOrderStatus).toHaveBeenCalledWith(
      "order-1",
      "return_requested",
      "buyer-1",
      "delivered"
    );
  });

  it("should throw ValidationError if reason is invalid", async () => {
    const input = {
      orderId: "order-1",
      buyerId: "buyer-1",
      reason: "not_satisfied" as unknown as import("@/domain/returns/entities/return-request").ReturnReason,
      images: ["img.png"],
      description: "some desc",
    };

    await expect(useCase.execute(input)).rejects.toThrow(ValidationError);
  });

  it("should throw ValidationError if images array is empty or exceeds 5", async () => {
    const inputEmpty = {
      orderId: "order-1",
      buyerId: "buyer-1",
      reason: "damaged" as const,
      images: [],
      description: "some desc",
    };

    const inputTooMany = {
      orderId: "order-1",
      buyerId: "buyer-1",
      reason: "damaged" as const,
      images: ["1", "2", "3", "4", "5", "6"],
      description: "some desc",
    };

    await expect(useCase.execute(inputEmpty)).rejects.toThrow(ValidationError);
    await expect(useCase.execute(inputTooMany)).rejects.toThrow(ValidationError);
  });

  it("should throw NotFoundError if order does not exist", async () => {
    vi.mocked(orderRepository.getOrderById).mockResolvedValueOnce(null);

    const input = {
      orderId: "order-invalid",
      buyerId: "buyer-1",
      reason: "damaged" as const,
      images: ["img.png"],
      description: "some desc",
    };

    await expect(useCase.execute(input)).rejects.toThrow(NotFoundError);
  });

  it("should throw ForbiddenError if order does not belong to buyer", async () => {
    const input = {
      orderId: "order-1",
      buyerId: "buyer-different",
      reason: "damaged" as const,
      images: ["img.png"],
      description: "some desc",
    };

    await expect(useCase.execute(input)).rejects.toThrow(ForbiddenError);
  });

  it("should throw ValidationError if order status is not delivered", async () => {
    const pendingOrder: Order = { ...mockOrder, status: "paid" };
    vi.mocked(orderRepository.getOrderById).mockResolvedValueOnce(pendingOrder);

    const input = {
      orderId: "order-1",
      buyerId: "buyer-1",
      reason: "damaged" as const,
      images: ["img.png"],
      description: "some desc",
    };

    await expect(useCase.execute(input)).rejects.toThrow(ValidationError);
  });

  it("should throw ValidationError if return window has expired (> 3 days)", async () => {
    const fourDaysAgo = new Date();
    fourDaysAgo.setDate(fourDaysAgo.getDate() - 4);

    const expiredOrder: Order = { ...mockOrder, updatedAt: fourDaysAgo };
    vi.mocked(orderRepository.getOrderById).mockResolvedValueOnce(expiredOrder);

    const input = {
      orderId: "order-1",
      buyerId: "buyer-1",
      reason: "damaged" as const,
      images: ["img.png"],
      description: "some desc",
    };

    await expect(useCase.execute(input)).rejects.toThrow(ValidationError);
  });

  it("should throw ValidationError if return request already exists for the order", async () => {
    vi.mocked(returnRepository.getReturnRequestByOrderId).mockResolvedValueOnce(mockReturnRequest);

    const input = {
      orderId: "order-1",
      buyerId: "buyer-1",
      reason: "damaged" as const,
      images: ["img.png"],
      description: "some desc",
    };

    await expect(useCase.execute(input)).rejects.toThrow(ValidationError);
  });
});
