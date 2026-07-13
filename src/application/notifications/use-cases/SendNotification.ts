import { NotificationDispatchService } from "@/domain/notifications/services/NotificationDispatchService";
import { NotificationType } from "@/domain/notifications/value-objects/NotificationType";
import { Notification } from "@/domain/notifications/entities/Notification";

export interface SendNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  link: string | null;
  metadata?: Record<string, any>;
}

export class SendNotification {
  constructor(private readonly dispatchService: NotificationDispatchService) {}

  async execute(input: SendNotificationInput): Promise<Notification> {
    return this.dispatchService.dispatch(
      input.userId,
      input.type,
      input.title,
      input.body,
      input.link,
      input.metadata
    );
  }
}
