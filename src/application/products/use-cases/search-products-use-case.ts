import { ProductRepository } from "@/domain/products/repositories/product-repository";
import { Product } from "@/domain/products/entities/product";

export interface SearchFilters {
  category?: string;
  occasion_tags?: string[];
  minPrice?: number;
  maxPrice?: number;
  productType?: string;
  sellerType?: "any" | "verified" | "bulk_ready";
  rating?: "any" | "4+" | "3+";
  city?: string;
  sortBy?: "relevance" | "price_asc" | "price_desc" | "newest" | "popular";
}

export class SearchProductsUseCase {
  constructor(private readonly productRepository: ProductRepository) {}

  async execute(
    query?: string,
    filters?: SearchFilters,
    page?: number,
    limit?: number
  ): Promise<{ products: Product[]; total: number; sellerRibbon?: any[] }> {
    return this.productRepository.searchProducts(query, filters, page, limit);
  }
}
