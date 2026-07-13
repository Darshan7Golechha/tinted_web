import { WishlistRepository } from "@/domain/wishlist/repositories/WishlistRepository";
import { ProductRepository } from "@/domain/products/repositories/product-repository";
import { CartRepository } from "@/domain/cart/repositories/cart-repository";
import { ValidationError, NotFoundError } from "@/domain/shared/errors";

export interface MoveToCartInput {
  wishlistId: string;
  productId: string;
  buyerId: string;
}

export class MoveToCart {
  constructor(
    private readonly wishlistRepository: WishlistRepository,
    private readonly productRepository: ProductRepository,
    private readonly cartRepository: CartRepository
  ) {}

  async execute(input: MoveToCartInput): Promise<void> {
    // 1. Verify wishlist ownership
    const wishlist = await this.wishlistRepository.getWishlistById(
      input.wishlistId,
      input.buyerId
    );
    if (!wishlist) {
      throw new NotFoundError("Wishlist not found.");
    }

    // 2. Verify product availability (published & in stock)
    const product = await this.productRepository.getProductById(input.productId);
    if (!product || !product.is_published || product.is_archived) {
      throw new ValidationError("Item is no longer available");
    }

    // Check stock status of variants
    const productVariants = product.variants || [];
    if (productVariants.length > 0) {
      const anyInStock = productVariants.some((v) => v.stock_status !== "out_of_stock");
      if (!anyInStock) {
        throw new ValidationError("Item is no longer available");
      }
    }

    // Find the first available variant (or null if no variants)
    const firstAvailableVariant = productVariants.find((v) => v.stock_status !== "out_of_stock");
    const variantId = firstAvailableVariant && firstAvailableVariant.id ? firstAvailableVariant.id : null;

    // 3. Add to cart
    await this.cartRepository.addToCart(
      input.buyerId,
      input.productId,
      variantId,
      product.moq || 1
    );

    // 4. Remove from wishlist
    await this.wishlistRepository.removeItem(input.wishlistId, input.productId);
  }
}
