import { BulkRequestRepository } from "@/domain/bulk-orders/repositories/bulk-request-repository";
import { ChatRepository } from "@/domain/chat/repositories/chat-repository";
import { BulkQuote, BulkRequest } from "@/domain/bulk-orders/entities/bulk-request";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";

export class AcceptBulkQuote {
  constructor(
    private readonly bulkRequestRepo: BulkRequestRepository,
    private readonly chatRepo: ChatRepository
  ) {}

  async execute(params: {
    buyerId: string;
    quoteId: string;
  }): Promise<{ quote: BulkQuote; bulkRequest: BulkRequest }> {
    const quote = await this.bulkRequestRepo.getQuoteById(params.quoteId);
    if (!quote) {
      throw new NotFoundError("Quote not found.");
    }

    const request = await this.bulkRequestRepo.getBulkRequestById(quote.bulkRequestId);
    if (!request) {
      throw new NotFoundError("Bulk order request not found.");
    }

    if (request.buyerId !== params.buyerId) {
      throw new ForbiddenError("Only the buyer who submitted this enquiry can accept this quote.");
    }

    if (quote.status === "accepted") {
      return { quote, bulkRequest: request };
    }

    if (quote.status !== "sent") {
      throw new ValidationError(`Quote cannot be accepted because its status is '${quote.status}'.`);
    }

    // Check expiry
    if (new Date(quote.validUntil).getTime() < Date.now()) {
      await this.bulkRequestRepo.updateQuoteStatus(quote.id, "expired");
      await this.bulkRequestRepo.updateBulkRequestStatus(request.id, "EXPIRED");
      throw new ValidationError("This quote has expired and cannot be accepted.");
    }

    // Mark quote as accepted
    await this.bulkRequestRepo.updateQuoteStatus(quote.id, "accepted");
    quote.status = "accepted";

    // Update BulkRequest status to QUOTE_ACCEPTED / PAYMENT_PENDING
    await this.bulkRequestRepo.updateBulkRequestStatus(request.id, "PAYMENT_PENDING");
    request.status = "PAYMENT_PENDING";

    // Send PAYMENT_REQUEST message in chat
    if (request.chatId) {
      const msgContent = JSON.stringify({
        quoteId: quote.id,
        bulkRequestId: request.id,
        version: quote.version,
        amount: quote.totalPrice,
        unitPrice: quote.unitPrice,
        quantity: quote.quantity,
        shippingCost: quote.shippingCost,
        status: "PAYMENT_PENDING",
      });

      await this.chatRepo.sendMessage(
        request.chatId,
        params.buyerId,
        "payment_request",
        msgContent,
        null
      );
    }

    return { quote, bulkRequest: request };
  }
}
