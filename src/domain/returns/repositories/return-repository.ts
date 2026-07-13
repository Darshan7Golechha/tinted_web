import { ReturnRequest, ReturnRequestStatus, ReturnReason } from "../entities/return-request";

export interface ReturnRepository {
  createReturnRequest(request: {
    orderId: string;
    buyerId: string;
    sellerId: string;
    reason: ReturnReason;
    images: string[];
    description: string | null;
  }): Promise<ReturnRequest>;

  getReturnRequestById(id: string): Promise<ReturnRequest | null>;

  getReturnRequestByOrderId(orderId: string): Promise<ReturnRequest | null>;

  updateReturnRequestStatus(
    id: string,
    status: ReturnRequestStatus,
    response: string | null
  ): Promise<void>;
}
