import { Address } from "./address";

export interface GiftOptions {
  giftMessage: string | null; // max 200 chars
  giftWrapping: boolean;
  noteToSeller: string | null; // max 300 chars
}

export interface SellerGroupCheckout {
  sellerId: string;
  storeName: string;
  storeSlug: string;
  items: Array<{
    productId: string;
    variantId: string | null;
    title: string;
    quantity: number;
    price: number;
  }>;
  subtotal: number;
  shippingCost: number;
  giftWrapCost: number;
  total: number;
  giftOptions: GiftOptions;
}

export interface CheckoutSnapshot {
  sellerGroups: SellerGroupCheckout[];
  totalAmount: number;
  platformFee: number; // 1% commission, not shown to buyer
}

export interface CheckoutSession {
  id: string;
  buyerId: string;
  cartSnapshot: CheckoutSnapshot;
  totalAmount: number;
  addressId: string | null;
  giftOptions: Record<string, GiftOptions> | null; // sellerId -> GiftOptions map
  expiresAt: Date;
  createdAt: Date;
}
