import { ProductRepository } from "@/domain/products/repositories/product-repository";
import { Product } from "@/domain/products/entities/product";
import { NotFoundError } from "@/domain/shared/errors";

export class GetProductUseCase {
  constructor(private readonly productRepository: ProductRepository) {}

  async execute(productId: string): Promise<Product> {
    const product = await this.productRepository.getProductById(productId);
    if (!product) {
      throw new NotFoundError("Product not found");
    }
    return product;
  }
}
