import { CustomRequestRepository } from "@/domain/orders/repositories/custom-request-repository";
import { BulkEnquiry, BulkEnquiryInputSchema, BulkEnquiryInput } from "@/domain/orders/entities/custom-request";
import { ValidationError, ForbiddenError } from "@/domain/shared/errors";

export interface SubmitBulkEnquiryInput {
  buyerId: string;
  buyerRole: string;
  enquiry: BulkEnquiryInput;
}

export class SubmitBulkEnquiry {
  constructor(private readonly customRequestRepository: CustomRequestRepository) {}

  async execute(input: SubmitBulkEnquiryInput): Promise<{ enquiry: BulkEnquiry; broadcastCount: number }> {
    const { buyerId, buyerRole, enquiry } = input;

    // 1. Block sellers from creating enquiries
    if (buyerRole === "seller") {
      throw new ForbiddenError("Sellers cannot submit bulk enquiries.");
    }

    // 2. Validate input schemas
    const parsed = BulkEnquiryInputSchema.safeParse(enquiry);
    if (!parsed.success) {
      throw new ValidationError("Invalid bulk enquiry details", parsed.error.flatten().fieldErrors);
    }

    // 3. Persist
    const bulkEnq = await this.customRequestRepository.createBulkEnquiry(buyerId, {
      productId: parsed.data.productId ?? null,
      category: parsed.data.category,
      quantity: parsed.data.quantity,
      budgetPerUnit: parsed.data.budgetPerUnit ?? null,
      deadline: parsed.data.deadline ?? null,
      brandingRequirements: parsed.data.brandingRequirements ?? null,
      notes: parsed.data.notes ?? null,
    });

    // 4. Broadcast: Notify all verified, bulk-ready sellers whose tags overlap with the category
    const bulkSellers = await this.customRequestRepository.findBulkSellersForCategory(parsed.data.category);

    bulkSellers.forEach((sellerId) => {
      console.log(
        `[Stub Notification] Broadcast bulk enquiry ${bulkEnq.id} to bulk-ready seller: ${sellerId}`
      );
    });

    return {
      enquiry: bulkEnq,
      broadcastCount: bulkSellers.length,
    };
  }
}
