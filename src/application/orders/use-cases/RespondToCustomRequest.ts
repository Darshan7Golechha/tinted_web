import { CustomRequestRepository } from "@/domain/orders/repositories/custom-request-repository";
import { ForbiddenError, ValidationError } from "@/domain/shared/errors";

export interface RespondToCustomRequestInput {
  requestId: string;
  sellerId: string;
  isSellerVerified: boolean;
}

export class RespondToCustomRequest {
  constructor(private readonly customRequestRepository: CustomRequestRepository) {}

  async execute(input: RespondToCustomRequestInput): Promise<void> {
    const { requestId, sellerId, isSellerVerified } = input;

    // 1. Enforce that the seller is verified
    if (!isSellerVerified) {
      throw new ForbiddenError("Get verified to respond to custom requests.");
    }

    // 2. Check for duplicate response
    const alreadyResponded = await this.customRequestRepository.hasSellerResponded(requestId, sellerId);
    if (alreadyResponded) {
      throw new ValidationError("You have already responded to this request.");
    }

    // 3. Respond atomically
    await this.customRequestRepository.respondToCustomRequest(requestId, sellerId);

    // 4. Log standard stub simulating chat thread/notification creation
    console.log(
      `[Stub Notification] Seller ${sellerId} responded to custom request ${requestId}. Simulated chat thread created.`
    );
  }
}
