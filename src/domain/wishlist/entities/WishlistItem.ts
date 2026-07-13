export interface WishlistItem {
  id: string;
  wishlistId: string;
  productId: string;
  createdAt: Date;
  product?: {
    id: string;
    name: string;
    price: number;
    images: string[];
    sellerId: string;
    isAvailable: boolean;
  };
}
