import { BulkRequestRepository } from "@/domain/bulk-orders/repositories/bulk-request-repository";
import { ChatRepository } from "@/domain/chat/repositories/chat-repository";
import { BulkRequestStatus, isValidBulkStatusTransition } from "@/domain/bulk-orders/entities/bulk-request-status";
import { BulkRequest } from "@/domain/bulk-orders/entities/bulk-request";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";

export class UpdateBulkRequestStatus {
  constructor(
    private readonly bulkRequestRepo: BulkRequestRepository,
    private readonly chatRepo: ChatRepository
  ) {}

  async execute(params: {
    userId: string;
    bulkRequestId: string;
    nextStatus: BulkRequestStatus;
    reason?: string;
  }): Promise<BulkRequest> {
    const request = await this.bulkRequestRepo.getBulkRequestById(params.bulkRequestId);
    if (!request) {
      throw new NotFoundError("Bulk order request not found.");
    }

    if (request.buyerId !== params.userId && request.sellerId !== params.userId) {
      throw new ForbiddenError("You are not authorized to update this bulk request.");
    }

    if (!isValidBulkStatusTransition(request.status, params.nextStatus)) {
      throw new ValidationError(
        `Invalid status transition from '${request.status}' to '${params.nextStatus}'.`
      );
    }

    await this.bulkRequestRepo.updateBulkRequestStatus(request.id, params.nextStatus);
    const oldStatus = request.status;
    request.status = params.nextStatus;

    if (request.chatId) {
      const msgContent = JSON.stringify({
        bulkRequestId: request.id,
        oldStatus,
        newStatus: params.nextStatus,
        reason: params.reason || null,
        updatedBy: params.userId,
      });

      const messageType = [
        "IN_PRODUCTION",
        "READY_TO_SHIP",
        "SHIPPED",
        "DELIVERED",
        "COMPLETED",
      ].includes(params.nextStatus)
        ? "order_status_update"
        : "system_event";

      await this.chatRepo.sendMessage(
        request.chatId,
        params.userId,
        messageType,
        msgContent,
        null
      );
    }

    return request;
  }
}
