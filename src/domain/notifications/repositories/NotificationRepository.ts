import { Notification } from "../entities/Notification";

export interface GetNotificationsOptions {
  cursor?: string;
  limit?: number;
  isRead?: boolean;
  type?: string;
}

export interface PaginatedNotifications {
  notifications: Notification[];
  nextCursor: string | null;
  hasMore: boolean;
  unreadCount: number;
}

export interface NotificationRepository {
  /** Create a new in-app notification. */
  create(
    notification: Omit<Notification, "id" | "createdAt" | "isRead">
  ): Promise<Notification>;

  /** Get a paginated/filtered list of notifications for a user, including total unread count. */
  getNotifications(
    userId: string,
    options?: GetNotificationsOptions
  ): Promise<PaginatedNotifications>;

  /** Mark a single notification as read. */
  markAsRead(id: string, userId: string): Promise<void>;

  /** Mark all notifications for a user as read. */
  markAllAsRead(userId: string): Promise<void>;

  /** Delete a single notification. */
  deleteNotification(id: string, userId: string): Promise<void>;

  /** Delete/clear all notifications for a user. */
  clearAll(userId: string): Promise<void>;
}
