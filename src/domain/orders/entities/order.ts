export type OrderStatus =
  | "accepted"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "completed"
  | "cancelled"
  | "return_requested"
  | "refunded";

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  variantId: string | null;
  quantity: number;
  unitPrice: number;
  personalisationDetails: string | null;
  createdAt: Date;
  productTitle?: string;
  productThumbnailUrl?: string | null;
  variantName?: string | null;
}

export interface Order {
  id: string;
  buyerId: string;
  sellerId: string;
  status: OrderStatus;
  totalPrice: number;
  shippingCost: number;
  giftWrapCost: number;
  platformFee: number;
  giftMessage: string | null;
  noteToSeller: string | null;
  addressId: string | null;
  checkoutSessionId: string | null;
  trackingUrl: string | null;
  trackingId: string | null;
  estimatedDeliveryDate: Date | null;
  cancelledAt: Date | null;
  cancellationReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  items?: OrderItem[];
  buyerProfile?: {
    fullName: string;
    email: string;
    phone?: string | null;
  } | null;
  shippingAddress?: {
    label: string;
    line1: string;
    line2: string | null;
    city: string;
    state: string;
    pincode: string;
  } | null;
}

export interface OrderStatusLog {
  id: string;
  orderId: string;
  userId: string;
  oldStatus: string | null;
  newStatus: string;
  timestamp: Date;
}
