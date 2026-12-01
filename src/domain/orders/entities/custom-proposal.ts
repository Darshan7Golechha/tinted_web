export type ProposalStatus = "pending" | "accepted" | "declined" | "paid";

export interface CustomProposal {
  id: string;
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
  images: string[];
  notes: string | null;
  status: ProposalStatus;
  orderId: string | null;
  checkoutSessionId: string | null;
  createdAt: Date;
  updatedAt: Date;
}
