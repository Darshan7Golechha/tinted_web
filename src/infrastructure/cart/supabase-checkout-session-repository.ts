import { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "../supabase/database.types";
import { CheckoutSessionRepository } from "@/domain/cart/repositories/checkout-session-repository";
import { CheckoutSession } from "@/domain/cart/entities/checkout-session";

export class SupabaseCheckoutSessionRepository implements CheckoutSessionRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  private mapToDomain(dbSession: any): CheckoutSession {
    return {
      id: dbSession.id,
      buyerId: dbSession.buyer_id,
      cartSnapshot: dbSession.cart_snapshot,
      totalAmount: parseFloat(dbSession.total_amount),
      addressId: dbSession.address_id,
      giftOptions: dbSession.gift_options,
      expiresAt: new Date(dbSession.expires_at),
      createdAt: new Date(dbSession.created_at),
    };
  }

  async createSession(
    buyerId: string,
    cartSnapshot: any,
    totalAmount: number,
    addressId: string | null,
    giftOptions: any | null,
    expiresAt: Date
  ): Promise<CheckoutSession> {
    const { data, error } = await this.supabase
      .from("checkout_sessions")
      .insert({
        buyer_id: buyerId,
        cart_snapshot: cartSnapshot,
        total_amount: totalAmount,
        address_id: addressId,
        gift_options: giftOptions,
        expires_at: expiresAt.toISOString(),
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create checkout session: ${error.message}`);
    }

    return this.mapToDomain(data);
  }

  async getSession(sessionId: string): Promise<CheckoutSession | null> {
    const { data, error } = await this.supabase
      .from("checkout_sessions")
      .select("*")
      .eq("id", sessionId)
      .single();

    if (error || !data) return null;
    return this.mapToDomain(data);
  }
}
