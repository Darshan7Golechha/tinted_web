import { CartRepository } from "@/domain/cart/repositories/cart-repository";
import { ProductRepository } from "@/domain/products/repositories/product-repository";
import { CartItem } from "@/domain/cart/entities/cart-item";
import { ValidationError, NotFoundError } from "@/domain/shared/errors";

export class UpdateCartItemQuantity {
  constructor(
    private readonly cartRepository: CartRepository,
    private readonly productRepository: ProductRepository
  ) {}

  async execute(buyerId: string, itemId: string, quantity: number): Promise<CartItem> {
    if (quantity < 1 || quantity > 99) {
      throw new ValidationError("Quantity must be between 1 and 99.");
    }

    // 1. Fetch current cart to check ownership
    const cart = await this.cartRepository.getCart(buyerId);
    const item = cart.find((i) => i.id === itemId);
    if (!item) {
      throw new NotFoundError("Cart item not found");
    }

    // 2. Fetch product to check MOQ
    const product = await this.productRepository.getProductById(item.productId);
    if (!product) {
      throw new NotFoundError("Product not found");
    }

    if (quantity < product.moq) {
      throw new ValidationError(`Minimum order quantity is ${product.moq}.`);
    }

    // 3. Update quantity
    return await this.cartRepository.updateQuantity(buyerId, itemId, quantity);
  }
}
