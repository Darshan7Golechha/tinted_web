import { NotificationType } from "../value-objects/NotificationType";

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  link: string | null;
  isRead: boolean;
  metadata: Record<string, any> | null;
  createdAt: Date;
}
