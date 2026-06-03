import { CartRepository } from "@/domain/cart/repositories/cart-repository";
import { ProductRepository } from "@/domain/products/repositories/product-repository";
import { CartItem } from "@/domain/cart/entities/cart-item";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";

export class AddToCart {
  constructor(
    private readonly cartRepository: CartRepository,
    private readonly productRepository: ProductRepository
  ) {}

  async execute(
    buyerId: string,
    buyerRole: string,
    productId: string,
    variantId: string | null,
    quantity: number = 1
  ): Promise<CartItem> {
    // 1. Block sellers from purchasing/adding to cart
    if (buyerRole === "seller") {
      throw new ForbiddenError("Sellers cannot add products to cart.");
    }

    // 2. Validate quantity limits
    if (quantity < 1 || quantity > 99) {
      throw new ValidationError("Quantity must be between 1 and 99.");
    }

    // 3. Fetch product
    const product = await this.productRepository.getProductById(productId);
    if (!product || product.is_archived) {
      throw new NotFoundError("Product not found");
    }

    // 4. Enforce listing status
    if (!product.is_published) {
      throw new ValidationError("This product is currently unavailable.");
    }

    // 5. Enforce MOQ
    if (quantity < product.moq) {
      throw new ValidationError(`Minimum order quantity is ${product.moq}.`);
    }

    // 6. Block made_to_order items from direct checkout cart
    if (product.product_type === "made_to_order") {
      throw new ValidationError(
        "Made-to-order items cannot be added to the cart directly. Please submit a request to order."
      );
    }

    // 7. Validate variant if applicable
    const productVariants = product.variants || [];
    if (productVariants.length > 0) {
      if (!variantId) {
        throw new ValidationError("Please select a product variant.");
      }

      const variant = productVariants.find((v) => v.id === variantId);
      if (!variant) {
        throw new ValidationError("Selected variant is invalid for this product.");
      }

      if (variant.stock_status === "out_of_stock") {
        throw new ValidationError("This product variant is currently out of stock.");
      }
    } else {
      if (variantId) {
        throw new ValidationError("This product does not have variants.");
      }
    }

    // 8. Add to cart
    return await this.cartRepository.addToCart(buyerId, productId, variantId, quantity);
  }
}
