import { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "../supabase/database.types";
import { CartRepository } from "@/domain/cart/repositories/cart-repository";
import { CartItem } from "@/domain/cart/entities/cart-item";
import { NotFoundError } from "@/domain/shared/errors";

export class SupabaseCartRepository implements CartRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  private mapToDomain(dbItem: any): CartItem {
    return {
      id: dbItem.id,
      buyerId: dbItem.buyer_id,
      productId: dbItem.product_id,
      variantId: dbItem.variant_id,
      quantity: dbItem.quantity,
      createdAt: new Date(dbItem.created_at),
      updatedAt: new Date(dbItem.updated_at),
    };
  }

  async getCart(buyerId: string): Promise<CartItem[]> {
    const { data, error } = await this.supabase
      .from("cart_items")
      .select("*")
      .eq("buyer_id", buyerId)
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error(`Failed to fetch cart: ${error.message}`);
    }

    return (data || []).map((item) => this.mapToDomain(item));
  }

  async addToCart(
    buyerId: string,
    productId: string,
    variantId: string | null,
    quantity: number
  ): Promise<CartItem> {
    // Check if duplicate exists
    let query = this.supabase
      .from("cart_items")
      .select("*")
      .eq("buyer_id", buyerId)
      .eq("product_id", productId);

    if (variantId) {
      query = query.eq("variant_id", variantId);
    } else {
      query = query.is("variant_id", null);
    }

    const { data: existingItems, error: findError } = await query;
    if (findError) {
      throw new Error(`Failed to check cart items: ${findError.message}`);
    }

    const existing = existingItems?.[0];

    if (existing) {
      // Increment quantity
      const newQty = Math.min(99, existing.quantity + quantity);
      const { data, error } = await this.supabase
        .from("cart_items")
        .update({ quantity: newQty, updated_at: new Date().toISOString() })
        .eq("id", existing.id)
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to update cart quantity: ${error.message}`);
      }

      return this.mapToDomain(data);
    } else {
      // Insert new
      const { data, error } = await this.supabase
        .from("cart_items")
        .insert({
          buyer_id: buyerId,
          product_id: productId,
          variant_id: variantId,
          quantity,
        })
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to add item to cart: ${error.message}`);
      }

      return this.mapToDomain(data);
    }
  }

  async updateQuantity(buyerId: string, itemId: string, quantity: number): Promise<CartItem> {
    const { data, error } = await this.supabase
      .from("cart_items")
      .update({ quantity, updated_at: new Date().toISOString() })
      .eq("id", itemId)
      .eq("buyer_id", buyerId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update quantity: ${error.message}`);
    }

    if (!data) {
      throw new NotFoundError("Cart item not found");
    }

    return this.mapToDomain(data);
  }

  async removeFromCart(buyerId: string, itemId: string): Promise<void> {
    const { error } = await this.supabase
      .from("cart_items")
      .delete()
      .eq("id", itemId)
      .eq("buyer_id", buyerId);

    if (error) {
      throw new Error(`Failed to remove item: ${error.message}`);
    }
  }

  async clearCart(buyerId: string): Promise<void> {
    const { error } = await this.supabase
      .from("cart_items")
      .delete()
      .eq("buyer_id", buyerId);

    if (error) {
      throw new Error(`Failed to clear cart: ${error.message}`);
    }
  }
}
