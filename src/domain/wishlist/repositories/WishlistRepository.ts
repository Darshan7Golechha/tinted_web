import { Wishlist } from "../entities/Wishlist";
import { WishlistItem } from "../entities/WishlistItem";

export interface WishlistRepository {
  /** Get all wishlists owned by a buyer. */
  getWishlists(buyerId: string): Promise<Wishlist[]>;

  /** Get a wishlist by its ID, optionally enforcing owner checks. */
  getWishlistById(id: string, buyerId?: string): Promise<Wishlist | null>;

  /** Get a wishlist by its public share token. */
  getWishlistByShareToken(token: string): Promise<Wishlist | null>;

  /** Create a new wishlist for a buyer. */
  createWishlist(buyerId: string, name: string): Promise<Wishlist>;

  /** Update a wishlist (e.g. rename, update sharing options). */
  updateWishlist(
    id: string,
    buyerId: string,
    updates: Partial<Omit<Wishlist, "id" | "buyerId" | "createdAt">>
  ): Promise<Wishlist>;

  /** Delete a wishlist. */
  deleteWishlist(id: string, buyerId: string): Promise<void>;

  /** Add a product to a wishlist. */
  addItem(wishlistId: string, productId: string): Promise<WishlistItem>;

  /** Remove a product from a wishlist. */
  removeItem(wishlistId: string, productId: string): Promise<void>;

  /** Get all items inside a wishlist (with product details). */
  getWishlistItems(wishlistId: string): Promise<WishlistItem[]>;

  /** Count how many items are currently in a wishlist. */
  getWishlistItemsCount(wishlistId: string): Promise<number>;
}
