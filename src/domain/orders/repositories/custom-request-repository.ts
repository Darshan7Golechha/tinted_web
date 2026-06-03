import { CustomRequest, BulkEnquiry } from "../entities/custom-request";

export interface CustomRequestRepository {
  createCustomRequest(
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
  ): Promise<CustomRequest>;

  createBulkEnquiry(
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
  ): Promise<BulkEnquiry>;

  findVerifiedSellersForCategory(category: string): Promise<string[]>;

  findBulkSellersForCategory(category: string): Promise<string[]>;

  getCustomRequestsForBuyer(buyerId: string): Promise<CustomRequest[]>;

  getCustomRequestsForSellerCategory(categoryTags: string[]): Promise<CustomRequest[]>;

  respondToCustomRequest(requestId: string, sellerId: string): Promise<void>;

  hasSellerResponded(requestId: string, sellerId: string): Promise<boolean>;
}
