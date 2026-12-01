import { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "../supabase/database.types";
import {
  ReviewRepository,
  ReviewFilterOptions,
  PaginatedReviews,
} from "@/domain/reviews/repositories/review-repository";
import {
  ProductReview,
  VendorReview,
  ReviewStats,
  SubmitReviewInput,
  ModerationStatus,
  ReviewSentiment,
} from "@/domain/reviews/entities/review";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;
const ELIGIBILITY_DAYS = 60;

export class SupabaseReviewRepository implements ReviewRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  // ─── Product Reviews ──────────────────────────────────────

  async submitProductReview(
    productId: string,
    buyerId: string,
    orderId: string,
    input: SubmitReviewInput
  ): Promise<ProductReview> {
    const { data, error } = await this.supabase
      .from("product_reviews")
      .insert({
        product_id: productId,
        buyer_id: buyerId,
        order_id: orderId,
        rating: input.rating,
        comment: input.comment,
        images: input.images,
      })
      .select("*, profiles:buyer_id(full_name, avatar_url)")
      .single();

    if (error) {
      throw new Error(`Failed to submit product review: ${error.message}`);
    }
    return this.mapProductReview(data);
  }

  async getProductReviews(
    productId: string,
    options?: ReviewFilterOptions
  ): Promise<PaginatedReviews<ProductReview>> {
    const limit = Math.min(options?.limit || DEFAULT_LIMIT, MAX_LIMIT);

    // Build query for reviews
    let query = this.supabase
      .from("product_reviews")
      .select("*, profiles:buyer_id(full_name, avatar_url)")
      .eq("product_id", productId)
      .eq("is_removed", false)
      .eq("moderation_status", "approved")
      .order("created_at", { ascending: false })
      .limit(limit + 1); // Fetch one extra to detect has_more

    if (options?.rating) {
      query = query.eq("rating", options.rating);
    }

    if (options?.cursor) {
      const { data: cursorRow } = await this.supabase
        .from("product_reviews")
        .select("created_at")
        .eq("id", options.cursor)
        .single();

      if (cursorRow) {
        query = query.lt("created_at", cursorRow.created_at);
      }
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Failed to fetch product reviews: ${error.message}`);
    }

    const rows = data || [];
    const hasMore = rows.length > limit;
    const reviews = rows.slice(0, limit).map((r: any) => this.mapProductReview(r));
    const nextCursor = hasMore && reviews.length > 0
      ? reviews[reviews.length - 1].id
      : null;

    // Fetch stats
    const stats = await this.getProductReviewStats(productId);

    return { reviews, stats, nextCursor, hasMore };
  }

  async getEligibleOrderForProduct(
    productId: string,
    buyerId: string
  ): Promise<string | null> {
    const cutoff = new Date(
      Date.now() - ELIGIBILITY_DAYS * 24 * 60 * 60 * 1000
    ).toISOString();

    // Find a delivered/completed order for this buyer that contains the product
    const { data, error } = await this.supabase
      .from("orders")
      .select("id, order_items!inner(product_id)")
      .eq("buyer_id", buyerId)
      .in("status", ["delivered", "completed"])
      .gte("updated_at", cutoff)
      .eq("order_items.product_id", productId)
      .limit(1)
      .single();

    if (error || !data) return null;
    return data.id;
  }

  async hasExistingProductReview(
    productId: string,
    buyerId: string,
    orderId: string
  ): Promise<boolean> {
    const { count, error } = await this.supabase
      .from("product_reviews")
      .select("id", { count: "exact", head: true })
      .eq("product_id", productId)
      .eq("buyer_id", buyerId)
      .eq("order_id", orderId);

    if (error) return false;
    return (count || 0) > 0;
  }

  // ─── Vendor Reviews ───────────────────────────────────────

  async submitVendorReview(
    sellerId: string,
    buyerId: string,
    orderId: string,
    input: SubmitReviewInput
  ): Promise<VendorReview> {
    const { data, error } = await this.supabase
      .from("vendor_reviews")
      .insert({
        seller_id: sellerId,
        buyer_id: buyerId,
        order_id: orderId,
        rating: input.rating,
        comment: input.comment,
        images: input.images,
      })
      .select("*, profiles:buyer_id(full_name, avatar_url)")
      .single();

    if (error) {
      throw new Error(`Failed to submit vendor review: ${error.message}`);
    }
    return this.mapVendorReview(data);
  }

  async getVendorReviews(
    sellerId: string,
    options?: ReviewFilterOptions
  ): Promise<PaginatedReviews<VendorReview>> {
    const limit = Math.min(options?.limit || DEFAULT_LIMIT, MAX_LIMIT);

    let query = this.supabase
      .from("vendor_reviews")
      .select("*, profiles:buyer_id(full_name, avatar_url)")
      .eq("seller_id", sellerId)
      .eq("is_removed", false)
      .eq("moderation_status", "approved")
      .order("created_at", { ascending: false })
      .limit(limit + 1);

    if (options?.rating) {
      query = query.eq("rating", options.rating);
    }

    if (options?.cursor) {
      const { data: cursorRow } = await this.supabase
        .from("vendor_reviews")
        .select("created_at")
        .eq("id", options.cursor)
        .single();

      if (cursorRow) {
        query = query.lt("created_at", cursorRow.created_at);
      }
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Failed to fetch vendor reviews: ${error.message}`);
    }

    const rows = data || [];
    const hasMore = rows.length > limit;
    const reviews = rows.slice(0, limit).map((r: any) => this.mapVendorReview(r));
    const nextCursor = hasMore && reviews.length > 0
      ? reviews[reviews.length - 1].id
      : null;

    const stats = await this.getVendorReviewStats(sellerId);

    return { reviews, stats, nextCursor, hasMore };
  }

  async getEligibleOrderForVendor(
    sellerId: string,
    buyerId: string
  ): Promise<string | null> {
    const cutoff = new Date(
      Date.now() - ELIGIBILITY_DAYS * 24 * 60 * 60 * 1000
    ).toISOString();

    const { data, error } = await this.supabase
      .from("orders")
      .select("id")
      .eq("buyer_id", buyerId)
      .eq("seller_id", sellerId)
      .in("status", ["delivered", "completed"])
      .gte("updated_at", cutoff)
      .limit(1)
      .single();

    if (error || !data) return null;
    return data.id;
  }

  async hasExistingVendorReview(
    sellerId: string,
    buyerId: string,
    orderId: string
  ): Promise<boolean> {
    const { count, error } = await this.supabase
      .from("vendor_reviews")
      .select("id", { count: "exact", head: true })
      .eq("seller_id", sellerId)
      .eq("buyer_id", buyerId)
      .eq("order_id", orderId);

    if (error) return false;
    return (count || 0) > 0;
  }

  async addSellerReply(reviewId: string, sellerId: string, reply: string): Promise<void> {
    const details = await this.getReviewReplyDetails(reviewId);
    if (!details) {
      throw new Error("Review not found.");
    }

    if (details.sellerId !== sellerId) {
      throw new Error("Unauthorized: Seller does not own this review.");
    }

    if (details.sellerReply !== null) {
      throw new Error("Review already has a reply.");
    }

    const table = details.type === "product" ? "product_reviews" : "vendor_reviews";
    const { error } = await this.supabase
      .from(table)
      .update({
        seller_reply: reply,
        seller_replied_at: new Date().toISOString(),
      })
      .eq("id", reviewId);

    if (error) {
      throw new Error(`Failed to add seller reply: ${error.message}`);
    }
  }

  async updateSellerReply(reviewId: string, sellerId: string, reply: string): Promise<void> {
    const details = await this.getReviewReplyDetails(reviewId);
    if (!details) {
      throw new Error("Review not found.");
    }

    if (details.sellerId !== sellerId) {
      throw new Error("Unauthorized: Seller does not own this review.");
    }

    if (details.sellerReply === null) {
      throw new Error("No reply exists to update.");
    }

    if (!details.sellerRepliedAt) {
      throw new Error("Invalid reply timestamp.");
    }

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    if (details.sellerRepliedAt < sevenDaysAgo) {
      throw new Error("Reply edit window has expired.");
    }

    const table = details.type === "product" ? "product_reviews" : "vendor_reviews";
    const { error } = await this.supabase
      .from(table)
      .update({
        seller_reply: reply,
        seller_reply_updated_at: new Date().toISOString(),
      })
      .eq("id", reviewId);

    if (error) {
      throw new Error(`Failed to update seller reply: ${error.message}`);
    }
  }

  async getReviewReplyDetails(reviewId: string): Promise<{
    sellerId: string;
    type: "product" | "vendor";
    sellerReply: string | null;
    sellerRepliedAt: Date | null;
  } | null> {
    const { data: prodData } = await this.supabase
      .from("product_reviews")
      .select("seller_reply, seller_replied_at, products!inner(seller_id)")
      .eq("id", reviewId)
      .maybeSingle();

    if (prodData && prodData.products) {
      const prods = prodData.products as unknown as ({ seller_id: string } | { seller_id: string }[]);
      const sellerId = Array.isArray(prods) ? prods[0].seller_id : prods.seller_id;
      return {
        sellerId,
        type: "product",
        sellerReply: prodData.seller_reply,
        sellerRepliedAt: prodData.seller_replied_at ? new Date(prodData.seller_replied_at) : null,
      };
    }

    const { data: vendData } = await this.supabase
      .from("vendor_reviews")
      .select("seller_reply, seller_replied_at, seller_id")
      .eq("id", reviewId)
      .maybeSingle();

    if (vendData) {
      return {
        sellerId: vendData.seller_id,
        type: "vendor",
        sellerReply: vendData.seller_reply,
        sellerRepliedAt: vendData.seller_replied_at ? new Date(vendData.seller_replied_at) : null,
      };
    }

    return null;
  }

  // ─── Private Helpers ──────────────────────────────────────

  private async getProductReviewStats(productId: string): Promise<ReviewStats> {
    const { data, error } = await this.supabase
      .from("product_reviews")
      .select("rating")
      .eq("product_id", productId)
      .eq("is_removed", false)
      .eq("moderation_status", "approved");

    if (error || !data) {
      return { avgRating: 0, reviewCount: 0, ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } };
    }

    return this.computeStats(data.map((r) => r.rating));
  }

  private async getVendorReviewStats(sellerId: string): Promise<ReviewStats> {
    const { data, error } = await this.supabase
      .from("vendor_reviews")
      .select("rating")
      .eq("seller_id", sellerId)
      .eq("is_removed", false)
      .eq("moderation_status", "approved");

    if (error || !data) {
      return { avgRating: 0, reviewCount: 0, ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } };
    }

    return this.computeStats(data.map((r) => r.rating));
  }

  private computeStats(ratings: number[]): ReviewStats {
    const distribution: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let sum = 0;
    for (const r of ratings) {
      sum += r;
      distribution[r as 1 | 2 | 3 | 4 | 5]++;
    }
    const count = ratings.length;
    const avg = count > 0 ? Math.round((sum / count) * 100) / 100 : 0;
    return { avgRating: avg, reviewCount: count, ratingDistribution: distribution };
  }

  private mapProductReview(row: any): ProductReview {
    const profiles = row.profiles;
    return {
      id: row.id,
      productId: row.product_id,
      buyerId: row.buyer_id,
      orderId: row.order_id,
      rating: row.rating,
      comment: row.comment,
      images: row.images || [],
      moderationStatus: row.moderation_status as ModerationStatus,
      sentiment: row.sentiment as ReviewSentiment | null,
      isRemoved: row.is_removed,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      sellerReply: row.seller_reply || null,
      sellerRepliedAt: row.seller_replied_at ? new Date(row.seller_replied_at) : null,
      sellerReplyUpdatedAt: row.seller_reply_updated_at ? new Date(row.seller_reply_updated_at) : null,
      buyerName: profiles?.full_name || "Anonymous",
      buyerAvatarUrl: profiles?.avatar_url || null,
    };
  }

  private mapVendorReview(row: any): VendorReview {
    const profiles = row.profiles;
    return {
      id: row.id,
      sellerId: row.seller_id,
      buyerId: row.buyer_id,
      orderId: row.order_id,
      rating: row.rating,
      comment: row.comment,
      images: row.images || [],
      moderationStatus: row.moderation_status as ModerationStatus,
      sentiment: row.sentiment as ReviewSentiment | null,
      isRemoved: row.is_removed,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      sellerReply: row.seller_reply || null,
      sellerRepliedAt: row.seller_replied_at ? new Date(row.seller_replied_at) : null,
      sellerReplyUpdatedAt: row.seller_reply_updated_at ? new Date(row.seller_reply_updated_at) : null,
      buyerName: profiles?.full_name || "Anonymous",
      buyerAvatarUrl: profiles?.avatar_url || null,
    };
  }
}
