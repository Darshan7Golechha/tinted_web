import { CustomRequestRepository } from "@/domain/orders/repositories/custom-request-repository";
import { CustomRequest, CustomRequestInputSchema, CustomRequestInput } from "@/domain/orders/entities/custom-request";
import { ValidationError, ForbiddenError } from "@/domain/shared/errors";
import { sanitizeText } from "@/infrastructure/utils/sanitize";

export interface SubmitCustomRequestInput {
  buyerId: string;
  buyerRole: string;
  request: CustomRequestInput;
}

function sanitizeValueRecursively(value: any): any {
  if (typeof value === "string") {
    return sanitizeText(value);
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeValueRecursively);
  }
  if (value !== null && typeof value === "object") {
    const sanitizedObj: Record<string, any> = {};
    for (const key of Object.keys(value)) {
      sanitizedObj[key] = sanitizeValueRecursively(value[key]);
    }
    return sanitizedObj;
  }
  return value;
}

export class SubmitCustomRequest {
  constructor(private readonly customRequestRepository: CustomRequestRepository) {}

  async execute(input: SubmitCustomRequestInput): Promise<{ request: CustomRequest; broadcastCount: number }> {
    const { buyerId, buyerRole, request } = input;

    // 1. Block sellers from creating requests
    if (buyerRole === "seller") {
      throw new ForbiddenError("Sellers cannot submit custom requests.");
    }

    // 2. Validate input schemas
    const parsed = CustomRequestInputSchema.safeParse(request);
    if (!parsed.success) {
      throw new ValidationError("Invalid custom request details", parsed.error.flatten().fieldErrors);
    }

    // 3. Expiration: 30 days from now
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    // Sanitize string values recursively
    const sanitizedTitle = sanitizeText(parsed.data.title);
    const sanitizedDescription = sanitizeText(parsed.data.description);
    const sanitizedMetadata = parsed.data.metadata ? sanitizeValueRecursively(parsed.data.metadata) : {};

    // 4. Persist
    const customReq = await this.customRequestRepository.createCustomRequest(buyerId, {
      title: sanitizedTitle,
      category: parsed.data.category,
      description: sanitizedDescription,
      budgetMin: parsed.data.budgetMin ?? null,
      budgetMax: parsed.data.budgetMax ?? null,
      deadline: parsed.data.deadline ?? null,
      referenceImages: parsed.data.referenceImages ?? [],
      expiresAt,
      requestType: parsed.data.requestType,
      metadata: sanitizedMetadata,
    });

    // 5. Broadcast: Notify all verified sellers whose tags overlap with the category
    const verifiedSellers = await this.customRequestRepository.findVerifiedSellersForCategory(parsed.data.category);

    verifiedSellers.forEach((sellerId) => {
      console.log(
        `[Stub Notification] Broadcast custom request ${customReq.id} to verified seller: ${sellerId}`
      );
    });

    return {
      request: customReq,
      broadcastCount: verifiedSellers.length,
    };
  }
}
