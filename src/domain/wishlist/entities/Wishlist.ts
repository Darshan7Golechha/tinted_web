export interface Wishlist {
  id: string;
  buyerId: string;
  name: string;
  isPublic: boolean;
  shareToken: string | null;
  createdAt: Date;
}
