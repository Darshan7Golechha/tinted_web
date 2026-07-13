import { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "../supabase/database.types";
import {
  NotificationRepository,
  GetNotificationsOptions,
  PaginatedNotifications,
} from "@/domain/notifications/repositories/NotificationRepository";
import { Notification } from "@/domain/notifications/entities/Notification";
import { NotificationType } from "@/domain/notifications/value-objects/NotificationType";

const DEFAULT_LIMIT = 20;

export class SupabaseNotificationRepository implements NotificationRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  async create(
    notification: Omit<Notification, "id" | "createdAt" | "isRead">
  ): Promise<Notification> {
    const { data, error } = await this.supabase
      .from("notifications")
      .insert({
        user_id: notification.userId,
        type: notification.type,
        title: notification.title,
        body: notification.body,
        link: notification.link,
        metadata: notification.metadata,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create notification: ${error.message}`);
    }

    return this.mapToDomain(data);
  }

  async getNotifications(
    userId: string,
    options?: GetNotificationsOptions
  ): Promise<PaginatedNotifications> {
    const limit = options?.limit || DEFAULT_LIMIT;

    let query = this.supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit + 1);

    if (options?.isRead !== undefined) {
      query = query.eq("is_read", options.isRead);
    }

    if (options?.type) {
      query = query.eq("type", options.type);
    }

    if (options?.cursor) {
      const { data: cursorRow } = await this.supabase
        .from("notifications")
        .select("created_at")
        .eq("id", options.cursor)
        .single();

      if (cursorRow) {
        query = query.lt("created_at", cursorRow.created_at);
      }
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Failed to fetch notifications: ${error.message}`);
    }

    const rows = data || [];
    const hasMore = rows.length > limit;
    const notifications = rows.slice(0, limit).map((r) => this.mapToDomain(r));
    const nextCursor = hasMore && notifications.length > 0
      ? notifications[notifications.length - 1].id
      : null;

    // Fetch unread count for the recipient
    const { count: unreadCount, error: countError } = await this.supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("is_read", false);

    if (countError) {
      throw new Error(`Failed to fetch unread notifications count: ${countError.message}`);
    }

    return {
      notifications,
      nextCursor,
      hasMore,
      unreadCount: unreadCount || 0,
    };
  }

  async markAsRead(id: string, userId: string): Promise<void> {
    const { error } = await this.supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      throw new Error(`Failed to mark notification as read: ${error.message}`);
    }
  }

  async markAllAsRead(userId: string): Promise<void> {
    const { error } = await this.supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", userId)
      .eq("is_read", false);

    if (error) {
      throw new Error(`Failed to mark all notifications as read: ${error.message}`);
    }
  }

  async deleteNotification(id: string, userId: string): Promise<void> {
    const { error } = await this.supabase
      .from("notifications")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      throw new Error(`Failed to delete notification: ${error.message}`);
    }
  }

  async clearAll(userId: string): Promise<void> {
    const { error } = await this.supabase
      .from("notifications")
      .delete()
      .eq("user_id", userId);

    if (error) {
      throw new Error(`Failed to clear all notifications: ${error.message}`);
    }
  }

  private mapToDomain(row: any): Notification {
    return {
      id: row.id,
      userId: row.user_id,
      type: row.type as NotificationType,
      title: row.title,
      body: row.body,
      link: row.link,
      isRead: row.is_read,
      metadata: row.metadata || null,
      createdAt: new Date(row.created_at),
    };
  }
}
