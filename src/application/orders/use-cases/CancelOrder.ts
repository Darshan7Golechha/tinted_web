import { OrderRepository } from "@/domain/orders/repositories/order-repository";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";

export interface CancelOrderInput {
  orderId: string;
  buyerId: string;
  reason: string;
}

export class CancelOrder {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(input: CancelOrderInput): Promise<void> {
    const { orderId, buyerId, reason } = input;

    if (!reason || reason.trim().length === 0) {
      throw new ValidationError("Cancellation reason is required.");
    }

    if (reason.length > 500) {
      throw new ValidationError("Cancellation reason cannot exceed 500 characters.");
    }

    // 1. Fetch order
    const order = await this.orderRepository.getOrderById(orderId);
    if (!order) {
      throw new NotFoundError("Order not found.");
    }

    // 2. Validate ownership
    if (order.buyerId !== buyerId) {
      throw new ForbiddenError("You are not authorized to cancel this order.");
    }

    // 3. Validate status
    if (order.status !== "paid" && order.status !== "accepted") {
      throw new ValidationError(`Cannot cancel an order with status: ${order.status}.`);
    }

    // 4. Enforce 2-hour cancellation window
    const twoHoursMs = 2 * 60 * 60 * 1000;
    if (order.createdAt.getTime() + twoHoursMs < Date.now()) {
      throw new ValidationError("Cancellation window has passed. Please raise a dispute if needed.");
    }

    // 5. Update order to cancelled
    const cancelledAt = new Date();
    await this.orderRepository.cancelOrder(orderId, reason, cancelledAt);

    // 6. Log status log transition
    await this.orderRepository.updateOrderStatus(
      orderId,
      "cancelled",
      buyerId,
      order.status
    );

    // Mock Refund Trigger (simulated success)
    console.log(
      `[Mock Refund] Refund triggered for Order ${orderId}. Amount: ₹${order.totalPrice}. Status: Captured successfully.`
    );

    // Stub: Notify seller
    console.log(
      `[Stub Notification] Notify Seller (${order.sellerId}): Order ${orderId} was cancelled by buyer. Reason: ${reason}`
    );
  }
}
