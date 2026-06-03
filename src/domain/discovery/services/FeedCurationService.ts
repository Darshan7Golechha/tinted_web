import { Product } from "@/domain/products/entities/product";

export interface CurationInput {
  personalized: Product[];
  trending: Product[];
  newArrivals: Product[];
  verified: Product[];
  allFallback: Product[];
  limit: number;
}

export class FeedCurationService {
  /**
   * Generates a curated product list for a user.
   * If authenticated & history exists: 40% personalized, 30% trending, 20% new arrivals, 10% verified.
   * Else (guest/no history): 50% trending, 30% new arrivals, 20% verified.
   */
  curateFeed(input: CurationInput, isGuestOrNoHistory: boolean): Product[] {
    const limit = input.limit || 20;
    const curatedList: Product[] = [];
    const addedIds = new Set<string>();

    const addProduct = (p: Product) => {
      if (!addedIds.has(p.id)) {
        curatedList.push(p);
        addedIds.add(p.id);
        return true;
      }
      return false;
    };

    // 1. Calculate quota sizes
    let personalizedCount = isGuestOrNoHistory ? 0 : Math.round(limit * 0.4);
    let trendingCount = isGuestOrNoHistory ? Math.round(limit * 0.5) : Math.round(limit * 0.3);
    let newArrivalsCount = isGuestOrNoHistory ? Math.round(limit * 0.3) : Math.round(limit * 0.2);
    let verifiedCount = isGuestOrNoHistory ? Math.round(limit * 0.2) : Math.round(limit * 0.1);

    // Make sure quotas sum to target limit (minor rounding adjustments)
    const totalQuotas = personalizedCount + trendingCount + newArrivalsCount + verifiedCount;
    if (totalQuotas < limit) {
      if (isGuestOrNoHistory) {
        trendingCount += limit - totalQuotas;
      } else {
        personalizedCount += limit - totalQuotas;
      }
    }

    // 2. Select items from each bucket up to the quota
    // Personalised
    if (!isGuestOrNoHistory && input.personalized.length > 0) {
      let added = 0;
      for (const p of input.personalized) {
        if (added >= personalizedCount) break;
        if (addProduct(p)) added++;
      }
    }

    // Trending
    let trendingAdded = 0;
    for (const p of input.trending) {
      if (trendingAdded >= trendingCount) break;
      if (addProduct(p)) trendingAdded++;
    }

    // New Arrivals
    let newArrivalsAdded = 0;
    for (const p of input.newArrivals) {
      if (newArrivalsAdded >= newArrivalsCount) break;
      if (addProduct(p)) newArrivalsAdded++;
    }

    // Verified
    let verifiedAdded = 0;
    for (const p of input.verified) {
      if (verifiedAdded >= verifiedCount) break;
      if (addProduct(p)) verifiedAdded++;
    }

    // 3. Fallback Cascades: If we haven't reached the limit, pull from other buckets in order
    const listsInOrder = [
      input.trending,
      input.newArrivals,
      input.verified,
      input.personalized,
      input.allFallback
    ];

    for (const list of listsInOrder) {
      if (curatedList.length >= limit) break;
      for (const p of list) {
        if (curatedList.length >= limit) break;
        addProduct(p);
      }
    }

    return curatedList;
  }
}
