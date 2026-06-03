import { Product } from "@/domain/products/entities/product";
import { SearchQuery } from "./SearchQuery";

export interface SellerCard {
  id: string;
  store_name: string;
  store_slug: string;
  avatar_url?: string;
  city?: string;
  state?: string;
  rating?: number;
  review_count?: number;
  is_verified?: boolean;
}

export interface SearchResult {
  products: Product[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  filtersApplied: Partial<SearchQuery>;
  sellerRibbon: SellerCard[];
  suggestions?: string[];
}
