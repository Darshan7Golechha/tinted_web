import { SupabaseClient } from "@supabase/supabase-js";
import { Product } from "@/domain/products/entities/product";
import { FeedCurationService } from "@/domain/discovery/services/FeedCurationService";

export interface GetHomeFeedInput {
  userId?: string;
  cursor?: string; // ISO timestamp of product created_at for pagination
  limit?: number;
}

export interface HomeFeedResult {
  data: Product[];
  meta: {
    next_cursor: string | null;
    has_more: boolean;
  };
  sections: {
    trending: Product[];
    new_arrivals: Product[];
  };
}

export class GetHomeFeed {
  private curationService = new FeedCurationService();

  constructor(private readonly supabase: SupabaseClient) {}

  async execute(input: GetHomeFeedInput): Promise<HomeFeedResult> {
    const limit = input.limit || 20;
    const isGuestOrNoHistory = !input.userId;

    // Map helper to domain entity
    const mapToDomain = (dbProduct: any): Product => ({
      id: dbProduct.id,
      seller_id: dbProduct.seller_id,
      title: dbProduct.title,
      description: dbProduct.description,
      price: Number(dbProduct.price),
      discounted_price: dbProduct.discounted_price ? Number(dbProduct.discounted_price) : null,
      product_type: dbProduct.product_type,
      category: dbProduct.category,
      occasion_tags: dbProduct.occasion_tags || [],
      video_url: dbProduct.video_url,
      thumbnail_url: dbProduct.thumbnail_url,
      delivery_estimate: dbProduct.delivery_estimate,
      shipping_cost: dbProduct.shipping_cost ? Number(dbProduct.shipping_cost) : 0,
      moq: dbProduct.moq,
      gift_wrap_available: dbProduct.gift_wrap_available,
      gift_wrap_price: dbProduct.gift_wrap_price ? Number(dbProduct.gift_wrap_price) : null,
      personalisation_instructions: dbProduct.personalisation_instructions,
      accepts_branding: dbProduct.accepts_branding,
      is_published: dbProduct.is_published,
      is_archived: dbProduct.is_archived,
      created_at: new Date(dbProduct.created_at),
      updated_at: new Date(dbProduct.updated_at),
      variants: dbProduct.product_variants || [],
      images: dbProduct.product_images || [],
    });

    // 1. Fetch Personalized Categories from search_logs (if user is logged in)
    let personalizedCategories: string[] = [];
    if (input.userId) {
      const { data: logs } = await this.supabase
        .from("search_logs")
        .select("filters_applied")
        .eq("user_id", input.userId)
        .order("created_at", { ascending: false })
        .limit(10);

      if (logs) {
        personalizedCategories = logs
          .map((log: any) => log.filters_applied?.category)
          .filter((cat): cat is string => typeof cat === "string");
      }
    }

    // 2. Fetch buckets from Supabase
    // A. Personalized products
    let personalizedProducts: Product[] = [];
    if (personalizedCategories.length > 0) {
      const { data: pData } = await this.supabase
        .from("products")
        .select(`
          *,
          product_variants (*),
          product_images (*),
          seller_profiles!inner (is_verified)
        `)
        .eq("is_published", true)
        .eq("is_archived", false)
        .in("category", personalizedCategories)
        .order("created_at", { ascending: false })
        .limit(20);
      
      if (pData) personalizedProducts = pData.map(mapToDomain);
    }

    // B. Trending products (since we don't have orders table, fallback to newest)
    let trendingProducts: Product[] = [];
    const { data: tData } = await this.supabase
      .from("products")
      .select(`
        *,
        product_variants (*),
        product_images (*),
        seller_profiles!inner (is_verified)
      `)
      .eq("is_published", true)
      .eq("is_archived", false)
      .order("created_at", { ascending: false }) // fallback chronological
      .limit(20);
    if (tData) trendingProducts = tData.map(mapToDomain);

    // C. New arrivals (created in last 14 days, or just general newest)
    let newArrivals: Product[] = [];
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

    const { data: nData } = await this.supabase
      .from("products")
      .select(`
        *,
        product_variants (*),
        product_images (*),
        seller_profiles!inner (is_verified)
      `)
      .eq("is_published", true)
      .eq("is_archived", false)
      .gte("created_at", fourteenDaysAgo.toISOString())
      .order("created_at", { ascending: false })
      .limit(20);
    
    if (nData && nData.length > 0) {
      newArrivals = nData.map(mapToDomain);
    } else {
      // fallback to newest general products if no arrivals in 14 days
      newArrivals = trendingProducts.slice(0, 10);
    }

    // D. Verified seller products
    let verifiedProducts: Product[] = [];
    const { data: vData } = await this.supabase
      .from("products")
      .select(`
        *,
        product_variants (*),
        product_images (*),
        seller_profiles!inner (is_verified)
      `)
      .eq("is_published", true)
      .eq("is_archived", false)
      .eq("seller_profiles.is_verified", true)
      .order("created_at", { ascending: false })
      .limit(20);
    if (vData) verifiedProducts = vData.map(mapToDomain);

    // 3. Apply Feed Curation service mixing
    const curatedFeed = this.curationService.curateFeed(
      {
        personalized: personalizedProducts,
        trending: trendingProducts,
        newArrivals: newArrivals,
        verified: verifiedProducts,
        allFallback: trendingProducts,
        limit: limit + 1 // fetch one more to check for has_more
      },
      isGuestOrNoHistory || personalizedProducts.length === 0
    );

    // Pagination slice
    const hasMore = curatedFeed.length > limit;
    const paginatedProducts = curatedFeed.slice(0, limit);
    const nextCursor = hasMore && paginatedProducts.length > 0
      ? paginatedProducts[paginatedProducts.length - 1].created_at.toISOString()
      : null;

    return {
      data: paginatedProducts,
      meta: {
        next_cursor: nextCursor,
        has_more: hasMore
      },
      sections: {
        trending: trendingProducts.slice(0, 6),
        new_arrivals: newArrivals.slice(0, 6)
      }
    };
  }
}
