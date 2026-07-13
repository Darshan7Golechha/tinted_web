import { SupabaseClient } from "@supabase/supabase-js";
import { LedgerRepository } from "@/domain/payments/repositories/LedgerRepository";
import { LedgerEntry, LedgerEntryType } from "@/domain/payments/entities/LedgerEntry";

export class SupabaseLedgerRepository implements LedgerRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  private mapToDomain(row: any): LedgerEntry {
    return {
      id: row.id,
      entryType: row.entry_type as LedgerEntryType,
      orderId: row.order_id,
      paymentId: row.payment_id,
      sellerId: row.seller_id,
      buyerId: row.buyer_id,
      amountPaise: row.amount_paise,
      runningBalancePaise: row.running_balance_paise,
      description: row.description,
      metadata: row.metadata,
      createdAt: new Date(row.created_at),
    };
  }

  async append(
    entry: Omit<LedgerEntry, "id" | "createdAt" | "runningBalancePaise">
  ): Promise<LedgerEntry> {
    // Compute running balance for the seller (if seller_id is present)
    let runningBalance = 0;

    if (entry.sellerId) {
      const currentBalance = await this.getRunningBalance(entry.sellerId);
      runningBalance = currentBalance + entry.amountPaise;
    }

    const { data, error } = await this.supabase
      .from("ledger_entries")
      .insert({
        entry_type: entry.entryType,
        order_id: entry.orderId,
        payment_id: entry.paymentId,
        seller_id: entry.sellerId,
        buyer_id: entry.buyerId,
        amount_paise: entry.amountPaise,
        running_balance_paise: runningBalance,
        description: entry.description,
        metadata: entry.metadata,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to append ledger entry: ${error.message}`);
    }

    return this.mapToDomain(data);
  }

  async getEntriesForOrder(orderId: string): Promise<LedgerEntry[]> {
    const { data, error } = await this.supabase
      .from("ledger_entries")
      .select("*")
      .eq("order_id", orderId)
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error(
        `Failed to fetch ledger entries for order: ${error.message}`
      );
    }

    return (data || []).map(this.mapToDomain);
  }

  async getEntriesForSeller(
    sellerId: string,
    fromDate?: Date,
    toDate?: Date
  ): Promise<LedgerEntry[]> {
    let query = this.supabase
      .from("ledger_entries")
      .select("*")
      .eq("seller_id", sellerId)
      .order("created_at", { ascending: true });

    if (fromDate) {
      query = query.gte("created_at", fromDate.toISOString());
    }
    if (toDate) {
      query = query.lte("created_at", toDate.toISOString());
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(
        `Failed to fetch ledger entries for seller: ${error.message}`
      );
    }

    return (data || []).map(this.mapToDomain);
  }

  async getRunningBalance(sellerId: string): Promise<number> {
    // Get the most recent ledger entry for this seller to read running balance
    const { data, error } = await this.supabase
      .from("ledger_entries")
      .select("running_balance_paise")
      .eq("seller_id", sellerId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new Error(
        `Failed to fetch running balance for seller: ${error.message}`
      );
    }

    return data?.running_balance_paise ?? 0;
  }
}
