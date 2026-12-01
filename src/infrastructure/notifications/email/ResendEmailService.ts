import { Resend } from "resend";

export class ResendEmailService {
  private resend: Resend | null = null;
  private defaultFrom: string;

  constructor() {
    const apiKey = process.env.RESEND_API_KEY;
    this.defaultFrom =
      process.env.RESEND_FROM_EMAIL ||
      "Tinted Marketplace <notifications@tinted.in>";

    if (apiKey && apiKey !== "your-resend-api-key") {
      this.resend = new Resend(apiKey);
    } else {
      console.warn(
        "[ResendEmailService] RESEND_API_KEY is not configured or is a placeholder. Email notifications will be logged to console."
      );
    }
  }

  async sendEmail(
    to: string,
    subject: string,
    html: string,
    fromOverride?: string
  ): Promise<void> {
    const from = fromOverride || this.defaultFrom;

    if (!this.resend) {
      console.log(
        `[Resend MOCK Email]
From:    ${from}
To:      ${to}
Subject: ${subject}
Body:    ${html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 200)}...`
      );
      return;
    }

    try {
      const { error } = await this.resend.emails.send({
        from,
        to,
        subject,
        html,
      });

      if (error) {
        console.error("[ResendEmailService] Resend API error:", error.message);
      } else {
        console.log(`[ResendEmailService] Email sent successfully to ${to} (${subject})`);
      }
    } catch (err) {
      console.error("[ResendEmailService] Unexpected error sending email:", err);
    }
  }
}

