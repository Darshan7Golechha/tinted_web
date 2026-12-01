import { BulkRequest, BulkQuote, SubmitBulkRequestInput, CreateBulkQuoteInput } from "../entities/bulk-request";
import { BulkRequestStatus } from "../entities/bulk-request-status";

export interface BulkRequestRepository {
  createBulkRequest(
    buyerId: string,
    sellerId: string,
    input: SubmitBulkRequestInput,
    chatId: string
  ): Promise<BulkRequest>;

  getBulkRequestById(id: string): Promise<BulkRequest | null>;

  getBulkRequestsForBuyer(buyerId: string): Promise<BulkRequest[]>;

  getBulkRequestsForSeller(sellerId: string): Promise<BulkRequest[]>;

  updateBulkRequestStatus(id: string, status: BulkRequestStatus): Promise<void>;

  updateBulkRequestChatId(id: string, chatId: string): Promise<void>;

  createBulkQuote(
    sellerId: string,
    input: CreateBulkQuoteInput,
    nextVersion: number
  ): Promise<BulkQuote>;

  getLatestQuoteForRequest(bulkRequestId: string): Promise<BulkQuote | null>;

  getQuoteById(quoteId: string): Promise<BulkQuote | null>;

  updateQuoteStatus(
    quoteId: string,
    status: "sent" | "accepted" | "rejected" | "superseded" | "expired",
    orderId?: string | null
  ): Promise<void>;

  supersedePreviousQuotes(bulkRequestId: string): Promise<void>;
}
