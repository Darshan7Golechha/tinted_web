import { Order, OrderStatus } from "../entities/order";

export interface OrderFilterOptions {
  status?: OrderStatus;
  limit?: number;
  cursor?: string;
  sort?: "newest" | "oldest";
}

export interface OrderRepository {
  createOrder(
    order: {
      buyerId: string;
      sellerId: string;
      totalPrice: number;
      shippingCost: number;
      giftWrapCost: number;
      platformFee: number;
      giftMessage: string | null;
      noteToSeller: string | null;
      addressId: string | null;
      checkoutSessionId: string | null;
    },
    items: {
      productId: string;
      variantId: string | null;
      quantity: number;
      unitPrice: number;
      personalisationDetails: string | null;
    }[]
  ): Promise<Order>;

  getOrderById(orderId: string): Promise<Order | null>;

  getOrdersForBuyer(buyerId: string, options?: OrderFilterOptions): Promise<Order[]>;

  getOrdersForSeller(sellerId: string, options?: OrderFilterOptions): Promise<Order[]>;

  updateOrderStatus(
    orderId: string,
    status: OrderStatus,
    userId: string,
    previousStatus: OrderStatus | null,
    trackingUrl?: string | null,
    estimatedDeliveryDate?: Date | null,
    trackingId?: string | null
  ): Promise<void>;

  cancelOrder(orderId: string, reason: string, cancelledAt: Date): Promise<void>;

  isSessionProcessed(sessionId: string): Promise<boolean>;

  getOrdersBySessionId(sessionId: string): Promise<Order[]>;

  getDeliveredOrdersOlderThan(days: number): Promise<Order[]>;

  getExpiredUnpaidCustomOrders(hours: number): Promise<Order[]>;
}
