import { OrderRepository } from "@/domain/orders/repositories/order-repository";
import { OrderStatus } from "@/domain/orders/entities/order";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";

export interface UpdateOrderStatusInput {
  orderId: string;
  requestedStatus: OrderStatus;
  userId: string;
  userRole: "buyer" | "seller" | "admin";
  trackingUrl?: string | null;
  trackingId?: string | null;
  estimatedDeliveryDate?: Date | null;
}

export class UpdateOrderStatus {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(input: UpdateOrderStatusInput): Promise<void> {
    const {
      orderId,
      requestedStatus,
      userId,
      userRole,
      trackingUrl,
      trackingId,
      estimatedDeliveryDate,
    } = input;

    // 1. Fetch order
    const order = await this.orderRepository.getOrderById(orderId);
    if (!order) {
      throw new NotFoundError("Order not found.");
    }

    const currentStatus = order.status;

    // 2. Validate participant authorization
    if (userRole === "seller" && order.sellerId !== userId) {
      throw new ForbiddenError("You are not authorized to manage this order.");
    }
    if (userRole === "buyer" && order.buyerId !== userId) {
      throw new ForbiddenError("You are not authorized to manage this order.");
    }

    // 3. Enforce Transition Logic and Role restrictions
    let isValid = false;

    if (currentStatus === "paid" && requestedStatus === "processing") {
      if (userRole === "seller") isValid = true;
    } else if (currentStatus === "processing" && requestedStatus === "shipped") {
      if (userRole === "seller") {
        if (!trackingId && !trackingUrl) {
          throw new ValidationError("Tracking ID or Tracking URL is required to ship the order.");
        }
        isValid = true;
      }
    } else if (currentStatus === "shipped" && requestedStatus === "delivered") {
      if (userRole === "buyer") isValid = true;
    } else if (currentStatus === "delivered" && requestedStatus === "completed") {
      // Completed is auto-triggered by system/cron or admin
      if (userRole === "admin" || userId === "system") isValid = true;
    } else if (currentStatus === "delivered" && requestedStatus === "return_requested") {
      if (userRole === "buyer") {
        // Enforce 3-day return window
        const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
        if (order.updatedAt.getTime() + threeDaysMs < Date.now()) {
          throw new ValidationError("Return window (3 days after delivery) has expired.");
        }
        isValid = true;
      }
    } else if (currentStatus === "return_requested" && requestedStatus === "refunded") {
      if (userRole === "admin" || userId === "system") isValid = true;
    } else if (currentStatus === "paid" && requestedStatus === "cancelled") {
      // Direct cancellation (if done via general update instead of CancelOrder)
      if (userRole === "buyer") {
        const twoHoursMs = 2 * 60 * 60 * 1000;
        if (order.createdAt.getTime() + twoHoursMs < Date.now()) {
          throw new ValidationError("Cancellation window has passed.");
        }
        isValid = true;
      }
    }

    if (!isValid) {
      throw new ValidationError(`Invalid status transition from ${currentStatus} to ${requestedStatus}.`);
    }

    // 4. Perform update
    await this.orderRepository.updateOrderStatus(
      orderId,
      requestedStatus,
      userId,
      currentStatus,
      trackingUrl,
      estimatedDeliveryDate,
      trackingId
    );

    // Stub: Send notification to the other party
    const recipientId = userRole === "buyer" ? order.sellerId : order.buyerId;
    console.log(
      `[Stub Notification] Notify User (${recipientId}): Order ${orderId} status changed from ${currentStatus} to ${requestedStatus}.`
    );
  }
}
