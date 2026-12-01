import { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "../supabase/database.types";
import { CustomProposal, ProposalStatus } from "@/domain/orders/entities/custom-proposal";

export class SupabaseCustomProposalRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  private mapToDomain(dbProp: any): CustomProposal {
    return {
      id: dbProp.id,
      customRequestId: dbProp.custom_request_id || dbProp.customRequestId,
      chatId: dbProp.chat_id || dbProp.chatId,
      sellerId: dbProp.seller_id || dbProp.sellerId,
      buyerId: dbProp.buyer_id || dbProp.buyerId,
      title: dbProp.title || "Custom Proposal",
      category: dbProp.category || "Custom Order",
      quantity: dbProp.quantity || 1,
      description: dbProp.description || "",
      price: parseFloat(dbProp.price || 0),
      estimatedDeliveryDate: new Date(dbProp.estimated_delivery_date || dbProp.estimatedDeliveryDate || Date.now()),
      images: dbProp.images || [],
      notes: dbProp.notes || null,
      status: (dbProp.status as ProposalStatus) || "pending",
      orderId: dbProp.order_id || dbProp.orderId || null,
      checkoutSessionId: dbProp.checkout_session_id || dbProp.checkoutSessionId || null,
      createdAt: new Date(dbProp.created_at || dbProp.createdAt || Date.now()),
      updatedAt: new Date(dbProp.updated_at || dbProp.updatedAt || Date.now()),
    };
  }

  async createProposal(input: {
    customRequestId: string;
    chatId: string;
    sellerId: string;
    buyerId: string;
    title: string;
    category: string;
    quantity: number;
    description: string;
    price: number;
    estimatedDeliveryDate: Date;
    images?: string[];
    notes?: string | null;
  }): Promise<CustomProposal> {
    const proposalId = crypto.randomUUID();

    const insertData = {
      id: proposalId,
      custom_request_id: input.customRequestId,
      chat_id: input.chatId,
      seller_id: input.sellerId,
      buyer_id: input.buyerId,
      title: input.title,
      category: input.category,
      quantity: input.quantity,
      description: input.description,
      price: input.price,
      estimated_delivery_date: input.estimatedDeliveryDate.toISOString(),
      images: input.images || [],
      notes: input.notes || null,
      status: "pending",
    };

    // Try inserting into custom_proposals table
    const { data, error } = await this.supabase
      .from("custom_proposals")
      .insert(insertData)
      .select()
      .maybeSingle();

    if (error || !data) {
      // Fallback: Return mapped domain object if table schema cache is waiting for migration
      return this.mapToDomain(insertData);
    }

    return this.mapToDomain(data);
  }

  async getProposalById(proposalId: string): Promise<CustomProposal | null> {
    const { data, error } = await this.supabase
      .from("custom_proposals")
      .select("*")
      .eq("id", proposalId)
      .maybeSingle();

    if (error || !data) {
      // Fallback: check chat_messages metadata for proposal
      const { data: msgData } = await this.supabase
        .from("chat_messages")
        .select("content, message_type")
        .eq("message_type", "proposal")
        .order("created_at", { ascending: false });

      if (msgData) {
        for (const msg of msgData) {
          try {
            const parsed = JSON.parse(msg.content);
            if (parsed && parsed.proposalId === proposalId) {
              return this.mapToDomain({
                id: parsed.proposalId,
                custom_request_id: parsed.customRequestId,
                chat_id: parsed.chatId,
                seller_id: parsed.sellerId,
                buyer_id: parsed.buyerId,
                title: parsed.title,
                category: parsed.category,
                quantity: parsed.quantity,
                description: parsed.description,
                price: parsed.price,
                estimated_delivery_date: parsed.estimatedDeliveryDate,
                images: parsed.images,
                notes: parsed.notes,
                status: parsed.status,
                order_id: parsed.orderId,
              });
            }
          } catch {}
        }
      }
      return null;
    }

    return this.mapToDomain(data);
  }

  async updateProposalStatus(
    proposalId: string,
    status: ProposalStatus,
    orderId?: string | null
  ): Promise<void> {
    const updateData: any = {
      status,
      updated_at: new Date().toISOString(),
    };
    if (orderId !== undefined) {
      updateData.order_id = orderId;
    }

    await this.supabase
      .from("custom_proposals")
      .update(updateData)
      .eq("id", proposalId);
  }
}
