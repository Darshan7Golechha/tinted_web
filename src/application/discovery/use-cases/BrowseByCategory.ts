import { ProductRepository } from "@/domain/products/repositories/product-repository";
import { Product } from "@/domain/products/entities/product";

export class BrowseByCategory {
  constructor(private readonly productRepository: ProductRepository) {}

  async execute(category: string, page: number = 1, limit: number = 20): Promise<{ products: Product[]; total: number }> {
    const cleanCategory = category.trim();
    if (!cleanCategory) throw new Error("Category cannot be empty");

    return this.productRepository.searchProducts(undefined, { category: cleanCategory }, page, limit);
  }
}
