import { Resend } from "resend";

export class ResendEmailService {
  private resend: Resend | null = null;

  constructor() {
    const apiKey = process.env.RESEND_API_KEY;
    if (apiKey) {
      this.resend = new Resend(apiKey);
    } else {
      console.warn(
        "[ResendEmailService] RESEND_API_KEY is not defined. Email notifications will be logged to console."
      );
    }
  }

  async sendEmail(to: string, subject: string, html: string): Promise<void> {
    if (!this.resend) {
      console.log(
        `[Resend MOCK Email]
To:      ${to}
Subject: ${subject}
Body:    ${html.replace(/<[^>]*>/g, " ").trim().slice(0, 150)}...`
      );
      return;
    }

    try {
      const { error } = await this.resend.emails.send({
        from: "Tinted Marketplace <notifications@tinted.in>",
        to,
        subject,
        html,
      });

      if (error) {
        console.error("[ResendEmailService] Resend API error:", error.message);
      }
    } catch (err) {
      console.error("[ResendEmailService] Unexpected error sending email:", err);
    }
  }
}
