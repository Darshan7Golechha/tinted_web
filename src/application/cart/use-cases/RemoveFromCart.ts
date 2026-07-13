import { CartRepository } from "@/domain/cart/repositories/cart-repository";
import { NotFoundError } from "@/domain/shared/errors";

export class RemoveFromCart {
  constructor(private readonly cartRepository: CartRepository) {}

  async execute(buyerId: string, itemId: string): Promise<void> {
    const cart = await this.cartRepository.getCart(buyerId);
    const item = cart.find((i) => i.id === itemId);
    if (!item) {
      throw new NotFoundError("Cart item not found");
    }

    await this.cartRepository.removeFromCart(buyerId, itemId);
  }
}
