import { Product } from "@/domain/products/entities/product";

export class SearchRankingService {
  /**
   * Sorts products based on a ranking algorithm:
   * 1. Verified sellers' products get a slight boost.
   * 2. High average ratings get a boost.
   * 3. Relevance ranking is primary if keyword search is applied.
   */
  rankProducts(products: Product[], hasKeyword: boolean): Product[] {
    // Clone list to avoid mutation
    const ranked = [...products];

    // If there is no keyword, sort primarily by created_at or general popularity
    // In search result scenarios, we can apply boosting:
    return ranked.sort((a, b) => {
      // Priority 1: Verified Seller Boost
      // (If a has a verified seller and b does not, we can rank a higher if their other metrics are similar)
      const aVerified = (a as any).seller_is_verified ? 1 : 0;
      const bVerified = (b as any).seller_is_verified ? 1 : 0;
      
      if (aVerified !== bVerified) {
        return bVerified - aVerified; // verified first
      }

      // Priority 2: Rating boost (if available)
      const aRating = (a as any).avg_rating || 0;
      const bRating = (b as any).avg_rating || 0;
      if (aRating !== bRating) {
        return bRating - aRating;
      }

      // Priority 3: Default chronological
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }
}
