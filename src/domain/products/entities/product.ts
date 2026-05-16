/**
 * Domain Entity: Product
 * Central product type for all listing types.
 */
export type ProductType = "direct" | "custom" | "made_to_order";
export type StockStatus = "in_stock" | "out_of_stock" | "made_to_order";

export interface Product {
  id: string;
  sellerId: string;
  title: string;
  description: string | null;
  productType: ProductType;
  category: string;
  occasionTags: string[];
  price: number;
  discountedPrice: number | null;
  shippingCost: number;
  minOrderQty: number;
  stockStatus: StockStatus;
  images: string[];
  videoUrl: string | null;
  thumbnailUrl: string;
  deliveryEstimate: string | null;
  personalisationInstructions: string | null;
  giftWrapAvailable: boolean;
  giftWrapPrice: number | null;
  acceptsBranding: boolean;
  isPublished: boolean;
  isArchived: boolean;
  viewsCount: number;
  avgRating: number | null;
  reviewCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductVariant {
  id: string;
  productId: string;
  variantType: string;
  variantName: string;
  priceModifier: number;
  stockStatus: StockStatus;
  sortOrder: number;
}
