import { ProductRepository } from "@/domain/products/repositories/product-repository";
import { UpdateProductInput, UpdateProductInputSchema, Product } from "@/domain/products/entities/product";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";
import sanitizeHtml from "sanitize-html";

export class UpdateProductUseCase {
  constructor(private readonly productRepository: ProductRepository) {}

  async execute(sellerId: string, productId: string, data: UpdateProductInput): Promise<Product> {
    // 1. Validate input
    const parsedData = UpdateProductInputSchema.safeParse(data);
    if (!parsedData.success) {
      throw new ValidationError("Invalid product data", parsedData.error.flatten().fieldErrors);
    }

    const validatedData = parsedData.data;

    // 2. Sanitize HTML description if provided
    if (validatedData.description) {
      validatedData.description = sanitizeHtml(validatedData.description, {
        allowedTags: sanitizeHtml.defaults.allowedTags.concat(['h1', 'h2']),
        allowedAttributes: {} // strip all attributes
      });
    }

    // 3. Check Ownership
    const existingProduct = await this.productRepository.getProductById(productId);
    if (!existingProduct) {
      throw new NotFoundError("Product not found");
    }
    
    if (existingProduct.seller_id !== sellerId) {
      throw new ForbiddenError("You do not have permission to update this product");
    }

    // 4. Update Product
    // Note: Checking active orders before price change is handled in the DB or via a separate domain service
    // For now, we update it via repository
    return this.productRepository.updateProduct(sellerId, productId, validatedData);
  }
}
