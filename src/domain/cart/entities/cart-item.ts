import { Product } from "@/domain/products/entities/product";

export interface CartItem {
  id: string;
  buyerId: string;
  productId: string;
  variantId: string | null;
  quantity: number;
  createdAt: Date;
  updatedAt: Date;
}

export type CartProduct = Pick<Product, "id" | "title" | "price"> & Partial<Product>;

export interface CartItemWithProduct extends CartItem {
  product: CartProduct | null;
  isAvailable: boolean;
  unavailableReason?: string;
}

export interface SellerGroup {
  sellerId: string;
  storeName: string;
  storeSlug: string;
  items: CartItemWithProduct[];
  subtotal: number;
  shippingCost: number;
  giftWrapCost: number;
  total: number;
  giftWrapAvailable: boolean;
}

export interface CartSummary {
  items: CartItemWithProduct[];
  totalItems: number;
  totalAmount: number;
  sellerGroups: SellerGroup[];
}
