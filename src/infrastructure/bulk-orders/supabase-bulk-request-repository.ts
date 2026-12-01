import { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "../supabase/database.types";
import { BulkRequestRepository } from "@/domain/bulk-orders/repositories/bulk-request-repository";
import {
  BulkRequest,
  BulkQuote,
  SubmitBulkRequestInput,
  CreateBulkQuoteInput,
  BulkQuoteStatus,
} from "@/domain/bulk-orders/entities/bulk-request";
import { BulkRequestStatus } from "@/domain/bulk-orders/entities/bulk-request-status";

export class SupabaseBulkRequestRepository implements BulkRequestRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  private mapRequestToDomain(row: any): BulkRequest {
    return {
      id: row.id,
      buyerId: row.buyer_id,
      sellerId: row.seller_id,
      productId: row.product_id,
      quantity: row.quantity,
      requiredDeliveryDate: new Date(row.required_delivery_date),
      customizationDetails: row.customization_details,
      targetBudget: row.target_budget ? parseFloat(row.target_budget) : null,
      deliveryLocation: row.delivery_location,
      additionalRequirements: row.additional_requirements || null,
      status: row.status as BulkRequestStatus,
      chatId: row.chat_id || null,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      product: row.products
        ? {
            id: row.products.id,
            title: row.products.title,
            thumbnailUrl: row.products.thumbnail_url || null,
            price: parseFloat(row.products.price || 0),
            acceptsBulkOrders: row.products.accepts_bulk_orders ?? true,
            minBulkQuantity: row.products.min_bulk_quantity || 1,
          }
        : undefined,
      buyerProfile: row.buyer_profile
        ? {
            id: row.buyer_profile.id,
            fullName: row.buyer_profile.full_name || "Buyer",
            avatarUrl: row.buyer_profile.avatar_url || null,
          }
        : undefined,
      sellerProfile: row.seller_profile
        ? {
            id: row.seller_profile.id,
            storeName: row.seller_profile.store_name || "Artisan Store",
            avatarUrl: row.seller_profile.avatar_url || null,
          }
        : undefined,
      quotes: row.bulk_quotes ? row.bulk_quotes.map((q: any) => this.mapQuoteToDomain(q)) : [],
    };
  }

  private mapQuoteToDomain(row: any): BulkQuote {
    return {
      id: row.id,
      bulkRequestId: row.bulk_request_id,
      version: row.version,
      sellerId: row.seller_id,
      unitPrice: parseFloat(row.unit_price || 0),
      quantity: row.quantity,
      customizationIncluded: row.customization_included ?? true,
      customizationNotes: row.customization_notes || null,
      shippingCost: parseFloat(row.shipping_cost || 0),
      subtotal: parseFloat(row.subtotal || 0),
      totalPrice: parseFloat(row.total_price || 0),
      validUntil: new Date(row.valid_until),
      status: row.status as BulkQuoteStatus,
      orderId: row.order_id || null,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }

  async createBulkRequest(
    buyerId: string,
    sellerId: string,
    input: SubmitBulkRequestInput,
    chatId: string
  ): Promise<BulkRequest> {
    const insertData = {
      buyer_id: buyerId,
      seller_id: sellerId,
      product_id: input.productId,
      quantity: input.quantity,
      required_delivery_date: new Date(input.requiredDeliveryDate).toISOString(),
      customization_details: input.customizationDetails,
      target_budget: input.targetBudget || null,
      delivery_location: input.deliveryLocation,
      additional_requirements: input.additionalRequirements || null,
      status: "REQUESTED",
      chat_id: chatId,
    };

    const { data, error } = await this.supabase
      .from("bulk_requests")
      .insert(insertData)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to create bulk request: ${error?.message || "Unknown error"}`);
    }

    return this.mapRequestToDomain(data);
  }

  async getBulkRequestById(id: string): Promise<BulkRequest | null> {
    const { data, error } = await this.supabase
      .from("bulk_requests")
      .select(`
        *,
        products ( id, title, thumbnail_url, price, accepts_bulk_orders, min_bulk_quantity ),
        buyer_profile:profiles!bulk_requests_buyer_id_fkey ( id, full_name, avatar_url ),
        seller_profile:seller_profiles!bulk_requests_seller_id_fkey ( id, store_name ),
        bulk_quotes ( * )
      `)
      .eq("id", id)
      .maybeSingle();

    if (error || !data) {
      // Fallback query without joins if strict foreign key aliases vary
      const { data: raw } = await this.supabase
        .from("bulk_requests")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (!raw) return null;
      return this.mapRequestToDomain(raw);
    }

    const domainReq = this.mapRequestToDomain(data);
    if (domainReq.quotes && domainReq.quotes.length > 0) {
      // sort quotes by version desc
      domainReq.quotes.sort((a, b) => b.version - a.version);
      domainReq.activeQuote = domainReq.quotes.find((q) => q.status === "sent" || q.status === "accepted") || domainReq.quotes[0];
    }
    return domainReq;
  }

  async getBulkRequestsForBuyer(buyerId: string): Promise<BulkRequest[]> {
    const { data, error } = await this.supabase
      .from("bulk_requests")
      .select(`
        *,
        products ( id, title, thumbnail_url, price ),
        bulk_quotes ( * )
      `)
      .eq("buyer_id", buyerId)
      .order("created_at", { ascending: false });

    if (error || !data) return [];
    return data.map((r) => this.mapRequestToDomain(r));
  }

  async getBulkRequestsForSeller(sellerId: string): Promise<BulkRequest[]> {
    const { data, error } = await this.supabase
      .from("bulk_requests")
      .select(`
        *,
        products ( id, title, thumbnail_url, price ),
        buyer_profile:profiles!bulk_requests_buyer_id_fkey ( id, full_name, avatar_url ),
        bulk_quotes ( * )
      `)
      .eq("seller_id", sellerId)
      .order("created_at", { ascending: false });

    if (error || !data) return [];
    return data.map((r) => this.mapRequestToDomain(r));
  }

  async updateBulkRequestStatus(id: string, status: BulkRequestStatus): Promise<void> {
    const { error } = await this.supabase
      .from("bulk_requests")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      throw new Error(`Failed to update bulk request status: ${error.message}`);
    }
  }

  async updateBulkRequestChatId(id: string, chatId: string): Promise<void> {
    await this.supabase
      .from("bulk_requests")
      .update({ chat_id: chatId, updated_at: new Date().toISOString() })
      .eq("id", id);
  }

  async createBulkQuote(
    sellerId: string,
    input: CreateBulkQuoteInput,
    nextVersion: number
  ): Promise<BulkQuote> {
    const subtotal = input.unitPrice * input.quantity;
    const totalPrice = subtotal + input.shippingCost;

    const insertData = {
      bulk_request_id: input.bulkRequestId,
      version: nextVersion,
      seller_id: sellerId,
      unit_price: input.unitPrice,
      quantity: input.quantity,
      customization_included: input.customizationIncluded ?? true,
      customization_notes: input.customizationNotes || null,
      shipping_cost: input.shippingCost || 0,
      subtotal,
      total_price: totalPrice,
      valid_until: new Date(input.validUntil).toISOString(),
      status: "sent",
    };

    const { data, error } = await this.supabase
      .from("bulk_quotes")
      .insert(insertData)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to create bulk quote: ${error?.message || "Unknown error"}`);
    }

    return this.mapQuoteToDomain(data);
  }

  async getLatestQuoteForRequest(bulkRequestId: string): Promise<BulkQuote | null> {
    const { data, error } = await this.supabase
      .from("bulk_quotes")
      .select("*")
      .eq("bulk_request_id", bulkRequestId)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;
    return this.mapQuoteToDomain(data);
  }

  async getQuoteById(quoteId: string): Promise<BulkQuote | null> {
    const { data, error } = await this.supabase
      .from("bulk_quotes")
      .select("*")
      .eq("id", quoteId)
      .maybeSingle();

    if (error || !data) return null;
    return this.mapQuoteToDomain(data);
  }

  async updateQuoteStatus(
    quoteId: string,
    status: "sent" | "accepted" | "rejected" | "superseded" | "expired",
    orderId?: string | null
  ): Promise<void> {
    const updateData: any = {
      status,
      updated_at: new Date().toISOString(),
    };
    if (orderId !== undefined) {
      updateData.order_id = orderId;
    }

    const { error } = await this.supabase
      .from("bulk_quotes")
      .update(updateData)
      .eq("id", quoteId);

    if (error) {
      throw new Error(`Failed to update quote status: ${error.message}`);
    }
  }

  async supersedePreviousQuotes(bulkRequestId: string): Promise<void> {
    await this.supabase
      .from("bulk_quotes")
      .update({ status: "superseded", updated_at: new Date().toISOString() })
      .eq("bulk_request_id", bulkRequestId)
      .eq("status", "sent");
  }
}
