import { CartItem } from "../entities/cart-item";

export interface CartRepository {
  getCart(buyerId: string): Promise<CartItem[]>;
  addToCart(
    buyerId: string,
    productId: string,
    variantId: string | null,
    quantity: number
  ): Promise<CartItem>;
  updateQuantity(buyerId: string, itemId: string, quantity: number): Promise<CartItem>;
  removeFromCart(buyerId: string, itemId: string): Promise<void>;
  clearCart(buyerId: string): Promise<void>;
}
