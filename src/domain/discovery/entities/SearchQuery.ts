export interface SearchQuery {
  q?: string;
  category?: string;
  occasion_tags?: string[];
  minPrice?: number;
  maxPrice?: number;
  productType?: string;
  sellerType?: "any" | "verified" | "bulk_ready";
  rating?: "any" | "4+" | "3+";
  city?: string;
  sortBy?: "relevance" | "price_asc" | "price_desc" | "newest" | "popular";
  page?: number;
  limit?: number;
}
