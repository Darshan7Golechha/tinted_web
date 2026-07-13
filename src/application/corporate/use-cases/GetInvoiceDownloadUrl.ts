import { InvoiceService } from "@/infrastructure/invoice/invoice-service";
import { createClient } from "@/infrastructure/supabase/client";

export class GetInvoiceDownloadUrl {
  private invoiceService = new InvoiceService();
  private supabase = createClient();

  async execute(orderId: string, requestingUserId: string): Promise<string> {
    // 1. Fetch order details to check participants
    const { data: order, error } = await this.supabase
      .from("orders")
      .select("buyer_id, seller_id")
      .eq("id", orderId)
      .single();

    if (error || !order) {
      throw new Error(`Order not found: ${error?.message || ""}`);
    }

    // 2. Allow if the requesting user is either the buyer or the seller
    if (requestingUserId === order.buyer_id || requestingUserId === order.seller_id) {
      return this.invoiceService.getSignedDownloadUrl(orderId);
    }

    // 3. Otherwise, check if user is an admin
    const { data: profile } = await this.supabase
      .from("profiles")
      .select("role")
      .eq("id", requestingUserId)
      .single();

    if (profile?.role === "admin") {
      return this.invoiceService.getSignedDownloadUrl(orderId);
    }

    throw new Error("Unauthorized to access this invoice");
  }
}
