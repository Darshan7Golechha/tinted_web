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
   * Dispatch a notification to in-app (database) and email channels via Resend.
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
        .select("email, full_name")
        .eq("id", userId)
        .single();

      if (profile?.email) {
        const siteUrl =
          process.env.NEXT_PUBLIC_SITE_URL ||
          process.env.NEXT_PUBLIC_APP_URL ||
          "http://localhost:3000";

        const subject = `Tinted: ${title.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, "").trim() || title}`;

        const fullLink = link ? (link.startsWith("http") ? link : `${siteUrl}${link}`) : null;

        const html = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>${title}</title>
          </head>
          <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
            <div style="max-width: 600px; margin: 32px auto; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
              
              <!-- Brand Header -->
              <div style="background-color: #4f46e5; padding: 24px; text-align: center;">
                <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px;">Tinted</h1>
                <p style="color: #c7d2fe; margin: 4px 0 0 0; font-size: 13px;">Handmade & Artisan Marketplace</p>
              </div>

              <!-- Main Body -->
              <div style="padding: 32px 24px;">
                <h2 style="color: #0f172a; margin: 0 0 16px 0; font-size: 20px; font-weight: 600; line-height: 1.3;">
                  ${title}
                </h2>
                
                <p style="color: #334155; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0;">
                  ${body}
                </p>

                ${
                  fullLink
                    ? `<div style="margin: 28px 0; text-align: center;">
                        <a href="${fullLink}" 
                           style="background-color: #4f46e5; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 10px; font-weight: 600; font-size: 14px; display: inline-block; box-shadow: 0 2px 4px rgba(79, 70, 229, 0.25);">
                          View Details
                        </a>
                       </div>`
                    : ""
                }
              </div>

              <!-- Footer -->
              <div style="background-color: #f8fafc; padding: 20px 24px; border-top: 1px solid #f1f5f9; text-align: center;">
                <p style="color: #64748b; font-size: 12px; margin: 0 0 8px 0;">
                  Sent via Tinted Notification System
                </p>
                <p style="color: #94a3b8; font-size: 11px; margin: 0;">
                  You received this notification because you are a registered user on <a href="${siteUrl}" style="color: #6366f1; text-decoration: none;">Tinted Marketplace</a>.
                </p>
              </div>

            </div>
          </body>
          </html>
        `;

        await this.emailService.sendEmail(profile.email, subject, html);
      }
    } catch (err) {
      console.error("[NotificationDispatchService] Error sending email:", err);
    }

    return notification;
  }
}

