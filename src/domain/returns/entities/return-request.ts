export type ReturnRequestStatus = "pending" | "accepted" | "disputed" | "resolved" | "rejected";
export type ReturnReason = "damaged" | "wrong_item";

export class ReturnRequest {
  constructor(
    public readonly id: string,
    public readonly orderId: string,
    public readonly buyerId: string,
    public readonly sellerId: string,
    public readonly reason: ReturnReason,
    public readonly images: string[],
    public readonly description: string | null,
    public readonly status: ReturnRequestStatus,
    public readonly response: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date
  ) {}
}
