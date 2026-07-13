import { NotificationRepository } from "../repositories/NotificationRepository";
import { ResendEmailService } from "@/infrastructure/notifications/email/ResendEmailService";
import { NotificationType } from "../value-objects/NotificationType";
import { Notification } from "../entities/Notification";
import { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "@/infrastructure/supabase/database.types";

export class NotificationDispatchService {
  constructor(
    private readonly notificationRepository: NotificationRepository,
    private readonly emailService: ResendEmailService,
    public readonly supabase: SupabaseClient<Database>
  ) {}

  /**
   * Dispatch a notification to in-app (database) and email channels.
   */
  async dispatch(
    userId: string,
    type: NotificationType,
    title: string,
    body: string,
    link: string | null,
    metadata?: Record<string, any>
  ): Promise<Notification> {
    // 1. Create in-app notification in DB
    const notification = await this.notificationRepository.create({
      userId,
      type,
      title,
      body,
      link,
      metadata: metadata || null,
    });

    // 2. Dispatch email notification via Resend
    try {
      const { data: profile } = await this.supabase
        .from("profiles")
        .select("email")
        .eq("id", userId)
        .single();

      if (profile?.email) {
        const subject = `Tinted: ${title}`;
        const html = `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #f1f5f9; border-radius: 16px; background-color: #ffffff;">
            <h2 style="color: #4f46e5; border-bottom: 1px solid #f1f5f9; padding-bottom: 12px; margin-top: 0; font-family: system-ui, sans-serif;">${title}</h2>
            <p style="color: #334155; font-size: 15px; line-height: 1.6; margin: 20px 0;">${body}</p>
            ${
              link
                ? `<div style="margin-top: 28px; text-align: center;">
                    <a href="${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}${link}" 
                       style="background-color: #4f46e5; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 12px; font-weight: 600; font-size: 14px; display: inline-block; transition: background-color 0.2s;">
                      View Details
                    </a>
                   </div>`
                : ""
            }
            <hr style="border: 0; border-top: 1px solid #f1f5f9; margin-top: 40px;" />
            <p style="color: #94a3b8; font-size: 11px; text-align: center; margin-bottom: 0;">
              You received this notification because you are a registered user of Tinted.
            </p>
          </div>
        `;

        await this.emailService.sendEmail(profile.email, subject, html);
      }
    } catch (err) {
      console.error("[NotificationDispatchService] Error sending email:", err);
    }

    return notification;
  }
}
