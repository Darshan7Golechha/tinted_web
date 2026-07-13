import { InvoiceService, InvoiceData } from "@/infrastructure/invoice/invoice-service";
import { createClient } from "@/infrastructure/supabase/client";

export class GenerateGSTInvoice {
  private invoiceService = new InvoiceService();
  private supabase = createClient();

  async execute(orderId: string): Promise<void> {
    // 1. Fetch order details
    const { data: order, error: orderError } = await this.supabase
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .single();

    if (orderError || !order) {
      throw new Error(`Order not found: ${orderError?.message || ""}`);
    }

    // 2. Fetch order items with product details (category and title)
    const { data: items, error: itemsError } = await this.supabase
      .from("order_items")
      .select(`
        quantity,
        unit_price,
        products (
          title,
          category
        )
      `)
      .eq("order_id", orderId);

    if (itemsError || !items) {
      throw new Error(`Order items not found: ${itemsError?.message || ""}`);
    }

    // 3. Fetch buyer corporate profile
    const { data: buyerCorp, error: buyerError } = await this.supabase
      .from("corporate_profiles")
      .select("*")
      .eq("id", order.buyer_id)
      .single();

    if (buyerError || !buyerCorp) {
      throw new Error(`Corporate buyer profile not found: ${buyerError?.message || ""}`);
    }

    // 4. Fetch seller profile & KYC details (for GSTIN)
    const { data: sellerProfile, error: sellerProfileError } = await this.supabase
      .from("seller_profiles")
      .select("store_name, city, state")
      .eq("id", order.seller_id)
      .single();

    if (sellerProfileError || !sellerProfile) {
      throw new Error(`Seller profile not found: ${sellerProfileError?.message || ""}`);
    }

    const { data: sellerKyc } = await this.supabase
      .from("seller_kyc")
      .select("gst_number")
      .eq("id", order.seller_id)
      .single();

    // 5. Structure data for PDF generation
    const invoiceData: InvoiceData = {
      orderId: order.id,
      orderNumber: order.id.slice(0, 8).toUpperCase(),
      createdAt: order.created_at,
      buyer: {
        companyName: buyerCorp.company_name,
        contactPerson: buyerCorp.contact_person,
        gstin: buyerCorp.gst_number || "",
        billingAddress: buyerCorp.billing_address || {},
      },
      seller: {
        storeName: sellerProfile.store_name,
        gstin: sellerKyc?.gst_number || "N/A",
        city: sellerProfile.city,
        state: sellerProfile.state,
      },
      items: items.map((item: any) => ({
        title: item.products?.title || "Product",
        quantity: item.quantity,
        unitPrice: Number(item.unit_price),
        category: item.products?.category || "Other",
      })),
      shippingCost: Number(order.shipping_cost),
      giftWrapCost: Number(order.gift_wrap_cost),
    };

    // 6. Generate and upload PDF
    const pdfBytes = await this.invoiceService.generateInvoicePdf(invoiceData);
    await this.invoiceService.uploadInvoice(order.id, pdfBytes);
  }
}
