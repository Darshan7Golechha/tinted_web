import { NotificationRepository } from "@/domain/notifications/repositories/NotificationRepository";

export interface MarkAsReadInput {
  id: string;
  userId: string;
}

export class MarkAsRead {
  constructor(private readonly notificationRepository: NotificationRepository) {}

  async execute(input: MarkAsReadInput): Promise<void> {
    await this.notificationRepository.markAsRead(input.id, input.userId);
  }
}
