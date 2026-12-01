import { describe, it, expect, vi, beforeEach } from "vitest";
import { RespondToReturn, RespondToReturnInput, DisputeRepository } from "./RespondToReturn";
import { ReturnRepository } from "@/domain/returns/repositories/return-repository";
import { OrderRepository } from "@/domain/orders/repositories/order-repository";
import { ReturnRequest } from "@/domain/returns/entities/return-request";
import { Order } from "@/domain/orders/entities/order";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";

describe("RespondToReturn UseCase", () => {
  let returnRepository: ReturnRepository;
  let orderRepository: OrderRepository;
  let disputeRepository: DisputeRepository;
  let useCase: RespondToReturn;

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
    totalPrice: 1200,
    shippingCost: 60,
    giftWrapCost: 0,
    platformFee: 60,
    giftMessage: null,
    noteToSeller: null,
    status: "return_requested",
    addressId: null,
    checkoutSessionId: null,
    trackingUrl: null,
    trackingId: null,
    estimatedDeliveryDate: null,
    cancelledAt: null,
    cancellationReason: null,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  beforeEach(() => {
    returnRepository = {
      createReturnRequest: vi.fn(),
      getReturnRequestById: vi.fn().mockResolvedValue(mockReturnRequest),
      getReturnRequestByOrderId: vi.fn(),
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

    disputeRepository = {
      createDispute: vi.fn(),
    };

    useCase = new RespondToReturn(returnRepository, orderRepository, disputeRepository);
  });

  it("should accept return request successfully, trigger refund and transition order to refunded", async () => {
    const input: RespondToReturnInput = {
      returnRequestId: "request-1",
      sellerId: "seller-1",
      action: "accept",
      response: "accepted returning goods",
    };

    await useCase.execute(input);

    expect(returnRepository.updateReturnRequestStatus).toHaveBeenCalledWith(
      "request-1",
      "accepted",
      "accepted returning goods"
    );
    expect(orderRepository.updateOrderStatus).toHaveBeenCalledWith(
      "order-1",
      "refunded",
      "seller-1",
      "return_requested"
    );
    expect(disputeRepository.createDispute).not.toHaveBeenCalled();
  });

  it("should dispute return request successfully, escalate to disputes log", async () => {
    const input: RespondToReturnInput = {
      returnRequestId: "request-1",
      sellerId: "seller-1",
      action: "dispute",
      response: "item was not damaged by us",
    };

    await useCase.execute(input);

    expect(returnRepository.updateReturnRequestStatus).toHaveBeenCalledWith(
      "request-1",
      "disputed",
      "item was not damaged by us"
    );
    expect(disputeRepository.createDispute).toHaveBeenCalledWith("request-1");
    expect(orderRepository.updateOrderStatus).not.toHaveBeenCalled();
  });

  it("should throw ValidationError if action is invalid", async () => {
    const input = {
      returnRequestId: "request-1",
      sellerId: "seller-1",
      action: "cancel" as unknown as "accept" | "dispute",
      response: "comment",
    };

    await expect(useCase.execute(input)).rejects.toThrow(ValidationError);
  });

  it("should throw ValidationError if response is empty or exceeds 500 chars", async () => {
    const inputEmpty = {
      returnRequestId: "request-1",
      sellerId: "seller-1",
      action: "accept" as const,
      response: "",
    };

    const inputTooLong = {
      returnRequestId: "request-1",
      sellerId: "seller-1",
      action: "accept" as const,
      response: "a".repeat(501),
    };

    await expect(useCase.execute(inputEmpty)).rejects.toThrow(ValidationError);
    await expect(useCase.execute(inputTooLong)).rejects.toThrow(ValidationError);
  });

  it("should throw NotFoundError if return request does not exist", async () => {
    vi.mocked(returnRepository.getReturnRequestById).mockResolvedValueOnce(null);

    const input = {
      returnRequestId: "request-invalid",
      sellerId: "seller-1",
      action: "accept" as const,
      response: "valid comment",
    };

    await expect(useCase.execute(input)).rejects.toThrow(NotFoundError);
  });

  it("should throw ForbiddenError if sellerId does not match seller_id on request", async () => {
    const input = {
      returnRequestId: "request-1",
      sellerId: "seller-different",
      action: "accept" as const,
      response: "valid comment",
    };

    await expect(useCase.execute(input)).rejects.toThrow(ForbiddenError);
  });

  it("should throw ValidationError if status is not pending", async () => {
    const completedRequest = new ReturnRequest(
      "request-1",
      "order-1",
      "buyer-1",
      "seller-1",
      "damaged",
      ["img1.png"],
      "evidence description",
      "accepted",
      null,
      new Date(),
      new Date()
    );
    vi.mocked(returnRepository.getReturnRequestById).mockResolvedValueOnce(completedRequest);

    const input = {
      returnRequestId: "request-1",
      sellerId: "seller-1",
      action: "accept" as const,
      response: "valid comment",
    };

    await expect(useCase.execute(input)).rejects.toThrow(ValidationError);
  });
});
