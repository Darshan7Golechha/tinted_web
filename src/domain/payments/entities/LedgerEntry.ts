export type LedgerEntryType =
  | "payment_received"
  | "platform_commission"
  | "seller_earning"
  | "refund_issued"
  | "refund_deduction"
  | "payout_disbursed"
  | "payout_failed"
  | "adjustment";

export interface LedgerEntry {
  id: string;
  entryType: LedgerEntryType;
  orderId: string | null;
  paymentId: string | null;
  sellerId: string | null;
  buyerId: string | null;
  amountPaise: number;
  runningBalancePaise: number;
  description: string;
  metadata: Record<string, any> | null;
  createdAt: Date;
}
