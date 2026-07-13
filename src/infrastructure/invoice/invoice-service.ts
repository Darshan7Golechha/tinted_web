import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { createClient } from "@/infrastructure/supabase/client";

export interface InvoiceData {
  orderId: string;
  orderNumber: string;
  createdAt: string;
  buyer: {
    companyName: string;
    contactPerson: string;
    gstin: string;
    billingAddress: {
      line1?: string;
      line2?: string;
      city?: string;
      state?: string;
      postalCode?: string;
    };
  };
  seller: {
    storeName: string;
    gstin: string;
    city: string;
    state: string;
  };
  items: Array<{
    title: string;
    quantity: number;
    unitPrice: number;
    category: string;
  }>;
  shippingCost: number;
  giftWrapCost: number;
}

export class InvoiceService {
  private supabase = createClient();

  /**
   * Generates a GST compliant invoice PDF using pdf-lib
   */
  async generateInvoicePdf(data: InvoiceData): Promise<Uint8Array> {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595.276, 841.89]); // A4 Size
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const { width, height } = page.getSize();
    let y = height - 50;

    const drawText = (text: string, x: number, yPos: number, size = 10, isBold = false) => {
      page.drawText(text, {
        x,
        y: yPos,
        size,
        font: isBold ? boldFont : font,
        color: rgb(0.1, 0.1, 0.1),
      });
    };

    const drawLine = (yPos: number) => {
      page.drawLine({
        start: { x: 50, y: yPos },
        end: { x: width - 50, y: yPos },
        thickness: 0.5,
        color: rgb(0.8, 0.8, 0.8),
      });
    };

    // Header
    drawText("TAX INVOICE", 50, y, 20, true);
    drawText("(GST Compliant)", 50, y - 15, 9, false);

    // Metadata Right-Aligned
    const timestamp = Date.now();
    const invNo = `INV-${data.orderId.slice(0, 8).toUpperCase()}-${timestamp}`;
    const invDate = new Date(data.createdAt).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    drawText(`Invoice No: ${invNo}`, width - 200, y, 10, true);
    drawText(`Date: ${invDate}`, width - 200, y - 15, 10, false);
    drawText(`Order ID: ${data.orderId}`, width - 200, y - 30, 8, false);

    y -= 50;
    drawLine(y);

    // Seller & Buyer Sections
    y -= 20;
    drawText("SOLD BY (SELLER):", 50, y, 10, true);
    drawText("BILLED TO (BUYER):", 300, y, 10, true);

    y -= 15;
    drawText(data.seller.storeName, 50, y, 10, false);
    drawText(data.buyer.companyName, 300, y, 10, false);

    y -= 12;
    drawText(`GSTIN: ${data.seller.gstin || "N/A"}`, 50, y, 9, false);
    drawText(`GSTIN: ${data.buyer.gstin || "N/A"}`, 300, y, 9, false);

    y -= 12;
    drawText(`Address: ${data.seller.city}, ${data.seller.state}`, 50, y, 9, false);
    const addr = data.buyer.billingAddress;
    const addrStr = [addr?.line1, addr?.line2, addr?.city, addr?.state, addr?.postalCode]
      .filter(Boolean)
      .join(", ");
    drawText(`Address: ${addrStr || "N/A"}`, 300, y, 9, false);
    
    y -= 12;
    drawText(`Contact: ${data.buyer.contactPerson}`, 300, y, 9, false);

    y -= 25;
    drawLine(y);

    // Table Headers
    y -= 20;
    drawText("Product Details", 50, y, 9, true);
    drawText("HSN", 250, y, 9, true);
    drawText("Qty", 300, y, 9, true);
    drawText("Unit Price", 340, y, 9, true);
    drawText("GST %", 410, y, 9, true);
    drawText("Taxable", 460, y, 9, true);
    drawText("Total", 510, y, 9, true);

    y -= 8;
    drawLine(y);

    let subtotal = 0;
    let totalTax = 0;

    // HSN Mapping Helper
    const getHsnCode = (category: string) => {
      const map: Record<string, string> = {
        Apparel: "6204",
        Jewelry: "7113",
        "Home Decor": "9403",
        "Bath & Beauty": "3304",
        "Toys & Games": "9503",
        "Art & Craft": "9701",
      };
      return map[category] || "9983";
    };

    data.items.forEach((item) => {
      y -= 18;
      const hsn = getHsnCode(item.category);
      const qty = item.quantity;
      const unitPrice = item.unitPrice;
      
      // Calculations assuming 18% GST built-in (tax inclusive)
      const itemTotal = unitPrice * qty;
      const taxableValue = itemTotal / 1.18;
      const tax = itemTotal - taxableValue;

      subtotal += taxableValue;
      totalTax += tax;

      // Draw item row
      drawText(item.title.length > 30 ? item.title.slice(0, 27) + "..." : item.title, 50, y, 9, false);
      drawText(hsn, 250, y, 9, false);
      drawText(qty.toString(), 300, y, 9, false);
      drawText(`₹${unitPrice.toFixed(2)}`, 340, y, 9, false);
      drawText("18%", 410, y, 9, false);
      drawText(`₹${taxableValue.toFixed(2)}`, 460, y, 9, false);
      drawText(`₹${itemTotal.toFixed(2)}`, 510, y, 9, false);
    });

    // Add shipping / gift wrap
    if (data.shippingCost > 0) {
      y -= 18;
      const taxable = data.shippingCost / 1.18;
      const tax = data.shippingCost - taxable;
      subtotal += taxable;
      totalTax += tax;

      drawText("Shipping Charges", 50, y, 9, false);
      drawText("9965", 250, y, 9, false);
      drawText("1", 300, y, 9, false);
      drawText(`₹${data.shippingCost.toFixed(2)}`, 340, y, 9, false);
      drawText("18%", 410, y, 9, false);
      drawText(`₹${taxable.toFixed(2)}`, 460, y, 9, false);
      drawText(`₹${data.shippingCost.toFixed(2)}`, 510, y, 9, false);
    }

    if (data.giftWrapCost > 0) {
      y -= 18;
      const taxable = data.giftWrapCost / 1.18;
      const tax = data.giftWrapCost - taxable;
      subtotal += taxable;
      totalTax += tax;

      drawText("Gift Wrapping Services", 50, y, 9, false);
      drawText("9983", 250, y, 9, false);
      drawText("1", 300, y, 9, false);
      drawText(`₹${data.giftWrapCost.toFixed(2)}`, 340, y, 9, false);
      drawText("18%", 410, y, 9, false);
      drawText(`₹${taxable.toFixed(2)}`, 460, y, 9, false);
      drawText(`₹${data.giftWrapCost.toFixed(2)}`, 510, y, 9, false);
    }

    y -= 10;
    drawLine(y);

    // CGST / SGST split
    const cgst = totalTax / 2;
    const sgst = totalTax / 2;
    const grandTotal = subtotal + totalTax;

    y -= 20;
    drawText("Taxable Subtotal:", 340, y, 9, false);
    drawText(`₹${subtotal.toFixed(2)}`, 480, y, 9, false);

    y -= 15;
    drawText("CGST (9%):", 340, y, 9, false);
    drawText(`₹${cgst.toFixed(2)}`, 480, y, 9, false);

    y -= 15;
    drawText("SGST (9%):", 340, y, 9, false);
    drawText(`₹${sgst.toFixed(2)}`, 480, y, 9, false);

    y -= 10;
    drawLine(y);

    y -= 20;
    drawText("Grand Total (INR):", 340, y, 11, true);
    drawText(`₹${grandTotal.toFixed(0)}.00`, 480, y, 11, true);

    // Footer Terms
    y -= 60;
    drawText("Terms & Conditions:", 50, y, 9, true);
    y -= 12;
    drawText("1. This is a computer-generated tax invoice and requires no physical signature.", 50, y, 8, false);
    y -= 10;
    drawText("2. Goods once sold are subject to the return policies defined on Tinted.", 50, y, 8, false);

    return await pdfDoc.save();
  }

  /**
   * Uploads invoice PDF directly to storage.
   */
  async uploadInvoice(orderId: string, pdfBytes: Uint8Array): Promise<string> {
    const filePath = `${orderId}/invoice.pdf`;
    
    const { data, error } = await this.supabase.storage
      .from("invoices")
      .upload(filePath, pdfBytes, {
        contentType: "application/pdf",
        upsert: true,
      });

    if (error) {
      throw new Error(`Failed to upload invoice to Supabase Storage: ${error.message}`);
    }

    return data.path;
  }

  /**
   * Generates a signed download URL valid for 60 minutes
   */
  async getSignedDownloadUrl(orderId: string): Promise<string> {
    const filePath = `${orderId}/invoice.pdf`;

    const { data, error } = await this.supabase.storage
      .from("invoices")
      .createSignedUrl(filePath, 3600); // 3600 seconds = 60 minutes

    if (error || !data?.signedUrl) {
      throw new Error(`Failed to create signed URL for invoice: ${error?.message || "URL not found"}`);
    }

    return data.signedUrl;
  }
}
