import { SupabaseClient } from "@supabase/supabase-js";
import { ReturnRequest, ReturnRequestStatus } from "@/domain/returns/entities/return-request";
import { ReturnRepository } from "@/domain/returns/repositories/return-repository";

export class SupabaseReturnRepository implements ReturnRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  private mapToEntity(row: any): ReturnRequest {
    return new ReturnRequest(
      row.id,
      row.order_id,
      row.buyer_id,
      row.seller_id,
      row.reason,
      row.images || [],
      row.description,
      row.status,
      row.response,
      new Date(row.created_at),
      new Date(row.updated_at)
    );
  }

  async createReturnRequest(request: {
    orderId: string;
    buyerId: string;
    sellerId: string;
    reason: any;
    images: string[];
    description: string | null;
  }): Promise<ReturnRequest> {
    const { data, error } = await this.supabase
      .from("return_requests")
      .insert({
        order_id: request.orderId,
        buyer_id: request.buyerId,
        seller_id: request.sellerId,
        reason: request.reason,
        images: request.images,
        description: request.description,
        status: "pending",
      })
      .select()
      .single();

    if (error) throw error;
    return this.mapToEntity(data);
  }

  async getReturnRequestById(id: string): Promise<ReturnRequest | null> {
    const { data, error } = await this.supabase
      .from("return_requests")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;
    return this.mapToEntity(data);
  }

  async getReturnRequestByOrderId(orderId: string): Promise<ReturnRequest | null> {
    const { data, error } = await this.supabase
      .from("return_requests")
      .select("*")
      .eq("order_id", orderId)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;
    return this.mapToEntity(data);
  }

  async updateReturnRequestStatus(
    id: string,
    status: ReturnRequestStatus,
    response: string | null
  ): Promise<void> {
    const { error } = await this.supabase
      .from("return_requests")
      .update({
        status,
        response,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) throw error;
  }
}
