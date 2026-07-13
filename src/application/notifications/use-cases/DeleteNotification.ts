import { NotificationRepository } from "@/domain/notifications/repositories/NotificationRepository";

export interface DeleteNotificationInput {
  id: string;
  userId: string;
}

export class DeleteNotification {
  constructor(private readonly notificationRepository: NotificationRepository) {}

  async execute(input: DeleteNotificationInput): Promise<void> {
    await this.notificationRepository.deleteNotification(input.id, input.userId);
  }
}
