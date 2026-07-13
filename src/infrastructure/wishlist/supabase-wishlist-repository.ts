import { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "../supabase/database.types";
import { WishlistRepository } from "@/domain/wishlist/repositories/WishlistRepository";
import { Wishlist } from "@/domain/wishlist/entities/Wishlist";
import { WishlistItem } from "@/domain/wishlist/entities/WishlistItem";

export class SupabaseWishlistRepository implements WishlistRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  async getWishlists(buyerId: string): Promise<Wishlist[]> {
    const { data, error } = await this.supabase
      .from("wishlists")
      .select("*")
      .eq("buyer_id", buyerId)
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error(`Failed to fetch wishlists: ${error.message}`);
    }

    return (data || []).map((row) => this.mapWishlist(row));
  }

  async getWishlistById(id: string, buyerId?: string): Promise<Wishlist | null> {
    let query = this.supabase.from("wishlists").select("*").eq("id", id);

    if (buyerId) {
      query = query.eq("buyer_id", buyerId);
    }

    const { data, error } = await query.maybeSingle();

    if (error || !data) return null;
    return this.mapWishlist(data);
  }

  async getWishlistByShareToken(token: string): Promise<Wishlist | null> {
    const { data, error } = await this.supabase
      .from("wishlists")
      .select("*")
      .eq("share_token", token)
      .maybeSingle();

    if (error || !data) return null;
    return this.mapWishlist(data);
  }

  async createWishlist(buyerId: string, name: string): Promise<Wishlist> {
    const { data, error } = await this.supabase
      .from("wishlists")
      .insert({
        buyer_id: buyerId,
        name,
        is_public: false,
        share_token: null,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create wishlist: ${error.message}`);
    }

    return this.mapWishlist(data);
  }

  async updateWishlist(
    id: string,
    buyerId: string,
    updates: Partial<Omit<Wishlist, "id" | "buyerId" | "createdAt">>
  ): Promise<Wishlist> {
    const updateData: any = {};
    if (updates.name !== undefined) updateData.name = updates.name;
    if (updates.isPublic !== undefined) updateData.is_public = updates.isPublic;
    if (updates.shareToken !== undefined) updateData.share_token = updates.shareToken;

    const { data, error } = await this.supabase
      .from("wishlists")
      .update(updateData)
      .eq("id", id)
      .eq("buyer_id", buyerId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update wishlist: ${error.message}`);
    }

    return this.mapWishlist(data);
  }

  async deleteWishlist(id: string, buyerId: string): Promise<void> {
    const { error } = await this.supabase
      .from("wishlists")
      .delete()
      .eq("id", id)
      .eq("buyer_id", buyerId);

    if (error) {
      throw new Error(`Failed to delete wishlist: ${error.message}`);
    }
  }

  async addItem(wishlistId: string, productId: string): Promise<WishlistItem> {
    const { data, error } = await this.supabase
      .from("wishlist_items")
      .insert({
        wishlist_id: wishlistId,
        product_id: productId,
      })
      .select("*, products:product_id(*)")
      .single();

    if (error) {
      throw new Error(`Failed to add item to wishlist: ${error.message}`);
    }

    return this.mapWishlistItem(data);
  }

  async removeItem(wishlistId: string, productId: string): Promise<void> {
    const { error } = await this.supabase
      .from("wishlist_items")
      .delete()
      .eq("wishlist_id", wishlistId)
      .eq("product_id", productId);

    if (error) {
      throw new Error(`Failed to remove item from wishlist: ${error.message}`);
    }
  }

  async getWishlistItems(wishlistId: string): Promise<WishlistItem[]> {
    const { data, error } = await this.supabase
      .from("wishlist_items")
      .select("*, products:product_id(*)")
      .eq("wishlist_id", wishlistId)
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch wishlist items: ${error.message}`);
    }

    return (data || []).map((row) => this.mapWishlistItem(row));
  }

  async getWishlistItemsCount(wishlistId: string): Promise<number> {
    const { count, error } = await this.supabase
      .from("wishlist_items")
      .select("id", { count: "exact", head: true })
      .eq("wishlist_id", wishlistId);

    if (error) {
      throw new Error(`Failed to get wishlist items count: ${error.message}`);
    }

    return count || 0;
  }

  private mapWishlist(row: any): Wishlist {
    return {
      id: row.id,
      buyerId: row.buyer_id,
      name: row.name,
      isPublic: row.is_public,
      shareToken: row.share_token || null,
      createdAt: new Date(row.created_at),
    };
  }

  private mapWishlistItem(row: any): WishlistItem {
    const product = row.products;
    return {
      id: row.id,
      wishlistId: row.wishlist_id,
      productId: row.product_id,
      createdAt: new Date(row.created_at),
      product: product
        ? {
            id: product.id,
            name: product.title,
            price: Number(product.price),
            images: product.thumbnail_url ? [product.thumbnail_url] : [],
            sellerId: product.seller_id,
            isAvailable: product.is_published && !product.is_archived,
          }
        : undefined,
    };
  }
}
