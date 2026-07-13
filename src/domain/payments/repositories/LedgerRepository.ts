import { LedgerEntry } from "../entities/LedgerEntry";

export interface LedgerRepository {
  /**
   * Append an immutable ledger entry.
   * Automatically computes running_balance_paise from the seller's last entry.
   */
  append(
    entry: Omit<LedgerEntry, "id" | "createdAt" | "runningBalancePaise">
  ): Promise<LedgerEntry>;

  /** Get all ledger entries for a specific order. */
  getEntriesForOrder(orderId: string): Promise<LedgerEntry[]>;

  /** Get ledger entries for a seller, optionally filtered by date range. */
  getEntriesForSeller(
    sellerId: string,
    fromDate?: Date,
    toDate?: Date
  ): Promise<LedgerEntry[]>;

  /** Get the current running balance for a seller (in paise). */
  getRunningBalance(sellerId: string): Promise<number>;
}
