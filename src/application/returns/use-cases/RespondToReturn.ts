import { OrderRepository } from "@/domain/orders/repositories/order-repository";
import { ReturnRepository } from "@/domain/returns/repositories/return-repository";
import { ReturnRequestStatus } from "@/domain/returns/entities/return-request";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";

export interface RespondToReturnInput {
  returnRequestId: string;
  sellerId: string;
  action: "accept" | "dispute";
  response: string;
}

export interface DisputeRepository {
  createDispute(returnRequestId: string): Promise<void>;
}

export class RespondToReturn {
  constructor(
    private readonly returnRepository: ReturnRepository,
    private readonly orderRepository: OrderRepository,
    private readonly disputeRepository: DisputeRepository
  ) {}

  async execute(input: RespondToReturnInput): Promise<void> {
    const { returnRequestId, sellerId, action, response } = input;

    // 1. Validation check
    if (!action || (action !== "accept" && action !== "dispute")) {
      throw new ValidationError("Action must be either 'accept' or 'dispute'.");
    }

    if (!response || response.trim().length === 0) {
      throw new ValidationError("Response comment is required.");
    }

    if (response.length > 500) {
      throw new ValidationError("Response comment cannot exceed 500 characters.");
    }

    // 2. Fetch return request
    const returnRequest = await this.returnRepository.getReturnRequestById(returnRequestId);
    if (!returnRequest) {
      throw new NotFoundError("Return request not found.");
    }

    // 3. Verify seller ownership
    if (returnRequest.sellerId !== sellerId) {
      throw new ForbiddenError("You are not authorized to respond to this return request.");
    }

    // 4. Validate return request status is pending
    if (returnRequest.status !== "pending") {
      throw new ValidationError(`Cannot respond to a return request with status: ${returnRequest.status}.`);
    }

    // 5. Fetch order for details
    const order = await this.orderRepository.getOrderById(returnRequest.orderId);
    if (!order) {
      throw new NotFoundError("Associated order not found.");
    }

    if (action === "accept") {
      // Accept return request
      await this.returnRepository.updateReturnRequestStatus(returnRequestId, "accepted", response);

      // Trigger mock refund via Razorpay API (simulated success)
      console.log(
        `[Mock Refund] Razorpay Refund triggered for Order ${order.id} Return Request ${returnRequestId}. Amount: ₹${order.totalPrice}. Status: Captured successfully.`
      );

      // Update order status to refunded
      await this.orderRepository.updateOrderStatus(
        order.id,
        "refunded",
        sellerId,
        "return_requested"
      );

      // Stub: Notify buyer
      console.log(
        `[Stub Notification] Notify Buyer (${returnRequest.buyerId}): Your return request for Order ${order.id} was accepted. Refund initiated.`
      );
    } else {
      // Dispute return request
      await this.returnRepository.updateReturnRequestStatus(returnRequestId, "disputed", response);

      // Escalate to Admin dispute queue
      await this.disputeRepository.createDispute(returnRequestId);

      // Stub: Notify buyer
      console.log(
        `[Stub Notification] Notify Buyer (${returnRequest.buyerId}): Your return request for Order ${order.id} was disputed by the seller. Escalated to admin review.`
      );
    }
  }
}
