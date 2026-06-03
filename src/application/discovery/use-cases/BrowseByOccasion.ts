import { ProductRepository } from "@/domain/products/repositories/product-repository";
import { Product } from "@/domain/products/entities/product";

export class BrowseByOccasion {
  constructor(private readonly productRepository: ProductRepository) {}

  async execute(occasionTag: string, page: number = 1, limit: number = 20): Promise<{ products: Product[]; total: number }> {
    const cleanTag = occasionTag.trim();
    if (!cleanTag) throw new Error("Occasion tag cannot be empty");

    return this.productRepository.searchProducts(undefined, { occasion_tags: [cleanTag] }, page, limit);
  }
}
