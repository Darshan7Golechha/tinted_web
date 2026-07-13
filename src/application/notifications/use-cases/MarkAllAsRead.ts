import { NotificationRepository } from "@/domain/notifications/repositories/NotificationRepository";

export interface MarkAllAsReadInput {
  userId: string;
}

export class MarkAllAsRead {
  constructor(private readonly notificationRepository: NotificationRepository) {}

  async execute(input: MarkAllAsReadInput): Promise<void> {
    await this.notificationRepository.markAllAsRead(input.userId);
  }
}
