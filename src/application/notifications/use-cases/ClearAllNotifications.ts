import { NotificationRepository } from "@/domain/notifications/repositories/NotificationRepository";

export interface ClearAllNotificationsInput {
  userId: string;
}

export class ClearAllNotifications {
  constructor(private readonly notificationRepository: NotificationRepository) {}

  async execute(input: ClearAllNotificationsInput): Promise<void> {
    await this.notificationRepository.clearAll(input.userId);
  }
}
