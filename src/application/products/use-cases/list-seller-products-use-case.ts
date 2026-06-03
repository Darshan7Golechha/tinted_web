import { ProductRepository } from "@/domain/products/repositories/product-repository";
import { Product } from "@/domain/products/entities/product";

export class ListSellerProductsUseCase {
  constructor(private readonly productRepository: ProductRepository) {}

  async execute(sellerId: string): Promise<Product[]> {
    return this.productRepository.getProductsBySeller(sellerId);
  }
}
