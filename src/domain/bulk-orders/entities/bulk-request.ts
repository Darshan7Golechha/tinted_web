import { z } from "zod";
import { BulkRequestStatus } from "./bulk-request-status";

export interface BulkRequest {
  id: string;
  buyerId: string;
  sellerId: string;
  productId: string;
  quantity: number;
  requiredDeliveryDate: Date;
  customizationDetails: string;
  targetBudget: number | null;
  deliveryLocation: string;
  additionalRequirements: string | null;
  status: BulkRequestStatus;
  chatId: string | null;
  createdAt: Date;
  updatedAt: Date;
  // Included relationships
  product?: {
    id: string;
    title: string;
    thumbnailUrl: string | null;
    price: number;
    acceptsBulkOrders?: boolean;
    minBulkQuantity?: number | null;
  } | null;
  buyerProfile?: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
  } | null;
  sellerProfile?: {
    id: string;
    storeName: string;
    avatarUrl: string | null;
  } | null;
  activeQuote?: BulkQuote | null;
  quotes?: BulkQuote[];
}

export type BulkQuoteStatus = "sent" | "accepted" | "rejected" | "superseded" | "expired";

export interface BulkQuote {
  id: string;
  bulkRequestId: string;
  version: number;
  sellerId: string;
  unitPrice: number;
  quantity: number;
  customizationIncluded: boolean;
  customizationNotes: string | null;
  shippingCost: number;
  subtotal: number;
  totalPrice: number;
  validUntil: Date;
  status: BulkQuoteStatus;
  orderId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export const SubmitBulkRequestInputSchema = z.object({
  productId: z.string().uuid("Invalid product ID"),
  quantity: z.number().min(1, "Quantity must be at least 1"),
  requiredDeliveryDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: "Invalid required delivery date",
  }),
  customizationDetails: z.string().min(1, "Customization details are required").max(2000),
  targetBudget: z.number().positive("Budget must be positive").nullable().optional(),
  deliveryLocation: z.string().min(1, "Delivery location is required").max(500),
  additionalRequirements: z.string().max(2000).nullable().optional(),
});

export const CreateBulkQuoteInputSchema = z.object({
  bulkRequestId: z.string().uuid("Invalid bulk request ID"),
  unitPrice: z.number().positive("Unit price must be greater than 0"),
  quantity: z.number().min(1, "Quantity must be at least 1"),
  customizationIncluded: z.boolean().default(true),
  customizationNotes: z.string().max(1000).nullable().optional(),
  shippingCost: z.number().min(0, "Shipping cost cannot be negative").default(0),
  validUntil: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: "Invalid valid until date",
  }),
});

export type SubmitBulkRequestInput = z.infer<typeof SubmitBulkRequestInputSchema>;
export type CreateBulkQuoteInput = z.infer<typeof CreateBulkQuoteInputSchema>;
