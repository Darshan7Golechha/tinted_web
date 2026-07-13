import { OrderRepository } from "@/domain/orders/repositories/order-repository";
import { ReturnRepository } from "@/domain/returns/repositories/return-repository";
import { ReturnRequest, ReturnReason } from "@/domain/returns/entities/return-request";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";

export interface SubmitReturnRequestInput {
  orderId: string;
  buyerId: string;
  reason: ReturnReason;
  images: string[];
  description: string | null;
}

export class SubmitReturnRequest {
  constructor(
    private readonly returnRepository: ReturnRepository,
    private readonly orderRepository: OrderRepository
  ) {}

  async execute(input: SubmitReturnRequestInput): Promise<ReturnRequest> {
    const { orderId, buyerId, reason, images, description } = input;

    // 1. Validation constraints
    if (!reason || (reason !== "damaged" && reason !== "wrong_item")) {
      throw new ValidationError("Reason must be either 'damaged' or 'wrong_item'.");
    }

    if (!images || images.length === 0) {
      throw new ValidationError("At least one evidence photo is required.");
    }

    if (images.length > 5) {
      throw new ValidationError("Maximum 5 evidence photos allowed.");
    }

    if (description && description.length > 500) {
      throw new ValidationError("Description cannot exceed 500 characters.");
    }

    // 2. Fetch and validate order
    const order = await this.orderRepository.getOrderById(orderId);
    if (!order) {
      throw new NotFoundError("Order not found.");
    }

    // 3. Validate ownership
    if (order.buyerId !== buyerId) {
      throw new ForbiddenError("You are not authorized to return this order.");
    }

    // 4. Validate order status is delivered
    if (order.status !== "delivered") {
      throw new ValidationError(`Cannot return an order with status: ${order.status}. Status must be 'delivered'.`);
    }

    // 5. Enforce 3-day return window
    const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
    const deliveredAt = order.updatedAt; // updatedAt represents delivery time when status is 'delivered'
    if (deliveredAt.getTime() + threeDaysMs < Date.now()) {
      throw new ValidationError("Return window has expired. Returns must be requested within 3 days of delivery.");
    }

    // 6. Check duplicate requests
    const existing = await this.returnRepository.getReturnRequestByOrderId(orderId);
    if (existing) {
      throw new ValidationError("A return request already exists for this order.");
    }

    // 7. Create ReturnRequest
    const returnRequest = await this.returnRepository.createReturnRequest({
      orderId,
      buyerId,
      sellerId: order.sellerId,
      reason,
      images,
      description,
    });

    // 8. Update order status to 'return_requested'
    await this.orderRepository.updateOrderStatus(
      orderId,
      "return_requested",
      buyerId,
      "delivered"
    );

    // Stub: Notify seller (in-app + email)
    console.log(
      `[Stub Notification] Notify Seller (${order.sellerId}): Return request submitted for Order ${orderId}. Reason: ${reason}`
    );

    return returnRequest;
  }
}
