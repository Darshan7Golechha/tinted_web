import { BulkRequestRepository } from "@/domain/bulk-orders/repositories/bulk-request-repository";
import { ChatRepository } from "@/domain/chat/repositories/chat-repository";
import { CreateBulkQuoteInput, CreateBulkQuoteInputSchema, BulkQuote } from "@/domain/bulk-orders/entities/bulk-request";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";

export class CreateBulkQuote {
  constructor(
    private readonly bulkRequestRepo: BulkRequestRepository,
    private readonly chatRepo: ChatRepository
  ) {}

  async execute(params: {
    sellerId: string;
    input: CreateBulkQuoteInput;
  }): Promise<BulkQuote> {
    const validatedInput = CreateBulkQuoteInputSchema.parse(params.input);

    const request = await this.bulkRequestRepo.getBulkRequestById(validatedInput.bulkRequestId);
    if (!request) {
      throw new NotFoundError("Bulk order request not found.");
    }

    if (request.sellerId !== params.sellerId) {
      throw new ForbiddenError("Only the assigned seller can create quotes for this request.");
    }

    const nonQuotableStates = ["QUOTE_ACCEPTED", "PAYMENT_PENDING", "PAID", "COMPLETED", "REJECTED", "CANCELLED"];
    if (nonQuotableStates.includes(request.status)) {
      throw new ValidationError(`Cannot create a quote when request status is ${request.status}.`);
    }

    const latestQuote = await this.bulkRequestRepo.getLatestQuoteForRequest(request.id);
    const nextVersion = latestQuote ? latestQuote.version + 1 : 1;

    // Supersede previous quotes
    await this.bulkRequestRepo.supersedePreviousQuotes(request.id);

    // Create quote
    const quote = await this.bulkRequestRepo.createBulkQuote(
      params.sellerId,
      validatedInput,
      nextVersion
    );

    // Update request status to QUOTED
    await this.bulkRequestRepo.updateBulkRequestStatus(request.id, "QUOTED");

    // Post quote message into chat
    if (request.chatId) {
      const isRevision = nextVersion > 1;
      const messageType = isRevision ? "quote_revision" : "quote";

      const msgPayload = JSON.stringify({
        quoteId: quote.id,
        bulkRequestId: request.id,
        version: quote.version,
        unitPrice: quote.unitPrice,
        quantity: quote.quantity,
        customizationIncluded: quote.customizationIncluded,
        customizationNotes: quote.customizationNotes,
        shippingCost: quote.shippingCost,
        subtotal: quote.subtotal,
        totalPrice: quote.totalPrice,
        validUntil: quote.validUntil.toISOString(),
        status: quote.status,
      });

      await this.chatRepo.sendMessage(
        request.chatId,
        params.sellerId,
        messageType,
        msgPayload,
        null
      );
    }

    return quote;
  }
}
