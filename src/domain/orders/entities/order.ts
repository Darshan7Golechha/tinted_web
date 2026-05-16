/**
 * Domain Entity: Order
 * Covers all 4 order types with their lifecycle.
 */
export type OrderType = "direct" | "custom" | "custom_request" | "bulk_enquiry";

export type OrderStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "completed"
  | "cancelled"
  | "return_requested"
  | "refunded";

export interface Order {
  id: string;
  buyerId: string;
  sellerId: string;
  productId: string | null;
  variantId: string | null;
  orderType: OrderType;
  status: OrderStatus;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  shippingCost: number;
  giftWrapCost: number;
  platformFee: number;
  giftMessage: string | null;
  noteToSeller: string | null;
  personalisationDetails: string | null;
  addressId: string;
  checkoutSessionId: string | null;
  trackingUrl: string | null;
  estimatedDeliveryDate: string | null;
  cancelledAt: Date | null;
  cancellationReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Valid status transitions.
 * Key = current status, Value = array of allowed next statuses.
 */
export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["accepted", "declined", "paid", "cancelled"],
  accepted: ["paid", "cancelled"],
  declined: [],
  paid: ["processing", "cancelled"],
  processing: ["shipped"],
  shipped: ["delivered"],
  delivered: ["completed", "return_requested"],
  completed: [],
  cancelled: [],
  return_requested: ["refunded"],
  refunded: [],
};
