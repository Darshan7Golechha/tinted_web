import { OrderRepository } from "@/domain/orders/repositories/order-repository";

export class AutoProcessOrders {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(): Promise<{ completedCount: number; cancelledCount: number }> {
    // 1. Process Auto-Completion for delivered orders (> 7 days)
    const oldDeliveredOrders = await this.orderRepository.getDeliveredOrdersOlderThan(7);
    let completedCount = 0;

    for (const order of oldDeliveredOrders) {
      try {
        await this.orderRepository.updateOrderStatus(
          order.id,
          "completed",
          "system",
          order.status
        );
        completedCount++;

        console.log(
          `[System Cron] Order ${order.id} auto-completed (delivered > 7 days).`
        );
        console.log(
          `[Stub Notification] Notify Buyer (${order.buyerId}) & Seller (${order.sellerId}): Order ${order.id} was auto-completed.`
        );
      } catch (err) {
        console.error(`Failed to auto-complete order ${order.id}:`, err);
      }
    }

    // 2. Process Auto-Cancellation for expired unpaid custom orders (> 48 hours)
    const expiredAcceptedOrders = await this.orderRepository.getExpiredUnpaidCustomOrders(48);
    let cancelledCount = 0;

    for (const order of expiredAcceptedOrders) {
      try {
        const cancelledAt = new Date();
        const reason = "Expired unpaid custom order (48-hour payment window passed).";
        
        await this.orderRepository.cancelOrder(order.id, reason, cancelledAt);
        await this.orderRepository.updateOrderStatus(
          order.id,
          "cancelled",
          "system",
          order.status
        );
        cancelledCount++;

        console.log(
          `[System Cron] Unpaid Custom Order ${order.id} auto-cancelled (unpaid > 48h).`
        );
        console.log(
          `[Stub Notification] Notify Buyer (${order.buyerId}) & Seller (${order.sellerId}): Custom Order ${order.id} cancelled due to payment expiry.`
        );
      } catch (err) {
        console.error(`Failed to auto-cancel custom order ${order.id}:`, err);
      }
    }

    return {
      completedCount,
      cancelledCount,
    };
  }
}
