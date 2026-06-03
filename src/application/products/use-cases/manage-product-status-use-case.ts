import { ProductRepository } from "@/domain/products/repositories/product-repository";
import { ForbiddenError, NotFoundError, ValidationError } from "@/domain/shared/errors";

export class ManageProductStatusUseCase {
  constructor(private readonly productRepository: ProductRepository) {}

  async publish(sellerId: string, kycStatus: string | null, productId: string): Promise<void> {
    if (kycStatus !== "approved") {
      throw new ForbiddenError("You must complete KYC verification before publishing products.");
    }

    const product = await this.productRepository.getProductById(productId);
    if (!product) {
      throw new NotFoundError("Product not found");
    }

    if (product.seller_id !== sellerId) {
      throw new ForbiddenError("You do not have permission to publish this product");
    }

    // Ensure at least one image exists before publishing
    if (!product.images || product.images.length === 0) {
      throw new ValidationError("Product must have at least one image to be published");
    }

    await this.productRepository.setPublishStatus(sellerId, productId, true);
  }

  async unpublish(sellerId: string, productId: string): Promise<void> {
    const product = await this.productRepository.getProductById(productId);
    if (!product) {
      throw new NotFoundError("Product not found");
    }

    if (product.seller_id !== sellerId) {
      throw new ForbiddenError("You do not have permission to unpublish this product");
    }

    await this.productRepository.setPublishStatus(sellerId, productId, false);
  }

  async archive(sellerId: string, productId: string): Promise<void> {
    const product = await this.productRepository.getProductById(productId);
    if (!product) {
      throw new NotFoundError("Product not found");
    }

    if (product.seller_id !== sellerId) {
      throw new ForbiddenError("You do not have permission to archive this product");
    }

    // Future enhancement: Check for active orders before archiving
    await this.productRepository.archiveProduct(sellerId, productId);
  }
}
