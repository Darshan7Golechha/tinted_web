import { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "../supabase/database.types";
import { CustomRequestRepository } from "@/domain/orders/repositories/custom-request-repository";
import { CustomRequest, BulkEnquiry } from "@/domain/orders/entities/custom-request";

export class SupabaseCustomRequestRepository implements CustomRequestRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  private mapToRequestDomain(dbReq: any): CustomRequest {
    return {
      id: dbReq.id,
      buyerId: dbReq.buyer_id,
      title: dbReq.title,
      category: dbReq.category,
      description: dbReq.description,
      budgetMin: dbReq.budget_min ? parseFloat(dbReq.budget_min) : null,
      budgetMax: dbReq.budget_max ? parseFloat(dbReq.budget_max) : null,
      deadline: dbReq.deadline ? new Date(dbReq.deadline) : null,
      referenceImages: dbReq.reference_images || [],
      expiresAt: new Date(dbReq.expires_at),
      responseCount: dbReq.response_count,
      respondedSellerIds: dbReq.responded_seller_ids || [],
      requestType: dbReq.request_type,
      metadata: dbReq.metadata || {},
      createdAt: new Date(dbReq.created_at),
    };
  }

  private mapToEnquiryDomain(dbEnq: any): BulkEnquiry {
    return {
      id: dbEnq.id,
      buyerId: dbEnq.buyer_id,
      productId: dbEnq.product_id,
      category: dbEnq.category,
      quantity: dbEnq.quantity,
      budgetPerUnit: dbEnq.budget_per_unit ? parseFloat(dbEnq.budget_per_unit) : null,
      deadline: dbEnq.deadline ? new Date(dbEnq.deadline) : null,
      brandingRequirements: dbEnq.branding_requirements,
      notes: dbEnq.notes,
      createdAt: new Date(dbEnq.created_at),
    };
  }

  async createCustomRequest(
    buyerId: string,
    request: {
      title: string;
      category: string;
      description: string;
      budgetMin: number | null;
      budgetMax: number | null;
      deadline: Date | null;
      referenceImages: string[];
      expiresAt: Date;
      requestType?: string;
      metadata?: Record<string, any>;
    }
  ): Promise<CustomRequest> {
    const { data, error } = await this.supabase
      .from("custom_order_requests")
      .insert({
        buyer_id: buyerId,
        title: request.title,
        category: request.category,
        description: request.description,
        budget_min: request.budgetMin,
        budget_max: request.budgetMax,
        deadline: request.deadline?.toISOString() || null,
        reference_images: request.referenceImages,
        expires_at: request.expiresAt.toISOString(),
        request_type: request.requestType || "Custom Handmade Product",
        metadata: request.metadata || {},
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create custom request: ${error.message}`);
    }

    return this.mapToRequestDomain(data);
  }

  async createBulkEnquiry(
    buyerId: string,
    enquiry: {
      productId: string | null;
      category: string;
      quantity: number;
      budgetPerUnit: number | null;
      deadline: Date | null;
      brandingRequirements: string | null;
      notes: string | null;
    }
  ): Promise<BulkEnquiry> {
    const { data, error } = await this.supabase
      .from("bulk_enquiries")
      .insert({
        buyer_id: buyerId,
        product_id: enquiry.productId,
        category: enquiry.category,
        quantity: enquiry.quantity,
        budget_per_unit: enquiry.budgetPerUnit,
        deadline: enquiry.deadline?.toISOString() || null,
        branding_requirements: enquiry.brandingRequirements,
        notes: enquiry.notes,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create bulk enquiry: ${error.message}`);
    }

    return this.mapToEnquiryDomain(data);
  }

  async findVerifiedSellersForCategory(category: string): Promise<string[]> {
    // All sellers on the platform — requests are visible to everyone,
    // artisans self-select based on their expertise
    const { data, error } = await this.supabase
      .from("seller_profiles")
      .select("id");

    if (error) return [];
    return (data || []).map((row) => row.id);
  }

  async findBulkSellersForCategory(category: string): Promise<string[]> {
    // Verified bulk sellers: seller_profiles.is_verified = true, is_bulk_ready = true, and specialization_tags contains category
    const { data, error } = await this.supabase
      .from("seller_profiles")
      .select("id")
      .eq("is_verified", true)
      .eq("is_bulk_ready", true)
      .contains("specialization_tags", [category]);

    if (error) return [];
    return (data || []).map((row) => row.id);
  }

  async getCustomRequestsForBuyer(buyerId: string): Promise<CustomRequest[]> {
    const { data, error } = await this.supabase
      .from("custom_order_requests")
      .select("*")
      .eq("buyer_id", buyerId)
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch custom requests for buyer: ${error.message}`);
    }

    return (data || []).map((row) => this.mapToRequestDomain(row));
  }

  async getCustomRequestsForSellerCategory(categoryTags: string[]): Promise<CustomRequest[]> {
    // Show all non-expired recent requests to all sellers — sellers self-select
    const { data, error } = await this.supabase
      .from("custom_order_requests")
      .select("*")
      .gt("expires_at", new Date().toISOString())
      .gte("created_at", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      throw new Error(`Failed to fetch custom requests for seller: ${error.message}`);
    }

    return (data || []).map((row) => this.mapToRequestDomain(row));
  }

  async hasSellerResponded(requestId: string, sellerId: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from("custom_order_requests")
      .select("responded_seller_ids")
      .eq("id", requestId)
      .single();

    if (error || !data) return false;
    const respondedSellers = data.responded_seller_ids || [];
    return respondedSellers.includes(sellerId);
  }

  async respondToCustomRequest(requestId: string, sellerId: string): Promise<void> {
    const { error } = await this.supabase.rpc("respond_to_custom_request", {
      p_request_id: requestId,
      p_seller_id: sellerId,
    });

    if (error) {
      throw new Error(`Failed to respond to custom request: ${error.message}`);
    }
  }
}
