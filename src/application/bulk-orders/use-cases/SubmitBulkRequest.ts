import { BulkRequestRepository } from "@/domain/bulk-orders/repositories/bulk-request-repository";
import { ChatRepository } from "@/domain/chat/repositories/chat-repository";
import { SubmitBulkRequestInput, SubmitBulkRequestInputSchema, BulkRequest } from "@/domain/bulk-orders/entities/bulk-request";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";
import { SupabaseClient } from "@supabase/supabase-js";

export class SubmitBulkRequest {
  constructor(
    private readonly bulkRequestRepo: BulkRequestRepository,
    private readonly chatRepo: ChatRepository,
    private readonly supabase: SupabaseClient
  ) {}

  async execute(params: {
    buyerId: string;
    input: SubmitBulkRequestInput;
  }): Promise<{ bulkRequest: BulkRequest; chatId: string }> {
    const validatedInput = SubmitBulkRequestInputSchema.parse(params.input);

    // 1. Fetch product details and bulk configuration
    const { data: product, error: prodErr } = await this.supabase
      .from("products")
      .select("id, title, price, thumbnail_url, seller_id, accepts_bulk_orders, min_bulk_quantity")
      .eq("id", validatedInput.productId)
      .eq("is_published", true)
      .eq("is_archived", false)
      .maybeSingle();

    if (prodErr || !product) {
      throw new NotFoundError("Product not found or unavailable for bulk requests.");
    }

    if (!product.accepts_bulk_orders) {
      throw new ValidationError("Seller does not accept bulk orders for this product.");
    }

    const minQty = product.min_bulk_quantity || 1;
    if (validatedInput.quantity < minQty) {
      throw new ValidationError(`Minimum order quantity for bulk request is ${minQty} units.`);
    }

    if (params.buyerId === product.seller_id) {
      throw new ForbiddenError("You cannot submit a bulk order request for your own product.");
    }

    const requestId = crypto.randomUUID();

    // 2. Reuse existing chat room between buyer and seller if available, else create new contextual room
    let chat = await this.chatRepo.findExistingChat(params.buyerId, product.seller_id);

    if (!chat) {
      const chatId = crypto.randomUUID();
      chat = await this.chatRepo.createChat(
        chatId,
        "contextual",
        requestId,
        [params.buyerId, product.seller_id]
      );
    }

    // 3. Create Bulk Request Entity
    const bulkRequest = await this.bulkRequestRepo.createBulkRequest(
      params.buyerId,
      product.seller_id,
      validatedInput,
      chat.id
    );

    // 4. Send BULK_REQUEST Message to Chat Room
    const msgContent = JSON.stringify({
      bulkRequestId: bulkRequest.id,
      productId: product.id,
      productTitle: product.title,
      productThumbnailUrl: product.thumbnail_url,
      quantity: bulkRequest.quantity,
      requiredDeliveryDate: bulkRequest.requiredDeliveryDate.toISOString(),
      customizationDetails: bulkRequest.customizationDetails,
      targetBudget: bulkRequest.targetBudget,
      deliveryLocation: bulkRequest.deliveryLocation,
      additionalRequirements: bulkRequest.additionalRequirements,
      status: bulkRequest.status,
    });

    await this.chatRepo.sendMessage(
      chat.id,
      params.buyerId,
      "bulk_request",
      msgContent,
      null
    );

    return { bulkRequest, chatId: chat.id };
  }
}
