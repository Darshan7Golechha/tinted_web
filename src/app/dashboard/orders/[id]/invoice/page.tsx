import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { Printer, ArrowLeft, CheckCircle2, ShieldCheck, Mail, Phone, MapPin, Sparkles } from "lucide-react";
import PrintInvoiceButton from "./PrintInvoiceButton";

export const metadata = {
  title: "Tax Invoice | Tinted Artisan Portal",
};

interface Props {
  params: Promise<{ id: string }>;
}

export default async function SellerOrderInvoicePage({ params }: Props) {
  const { id: orderId } = await params;
  const supabase = await createServerSupabaseClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Fetch complete order details
  const { data: order, error } = await supabase
    .from("orders")
    .select(`
      id,
      status,
      total_price,
      shipping_cost,
      gift_wrap_cost,
      created_at,
      address_id,
      buyer_id,
      seller_id,
      gift_message,
      note_to_seller,
      profiles:buyer_id (
        full_name,
        email,
        phone
      ),
      addresses:address_id (
        label,
        line1,
        line2,
        city,
        state,
        pincode
      ),
      order_items (
        id,
        quantity,
        unit_price,
        products (
          id,
          title,
          category
        ),
        product_variants (
          variant_name
        )
      )
    `)
    .eq("id", orderId)
    .single();

  if (error || !order) {
    notFound();
  }

  // Ensure seller owns this order
  if (order.seller_id !== user.id) {
    // Check if admin
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin") {
      redirect("/dashboard/orders");
    }
  }

  // Fetch seller profile details
  const { data: sellerProfile } = await supabase
    .from("seller_profiles")
    .select("store_name, store_slug, city, state, bio")
    .eq("id", order.seller_id)
    .single();

  const { data: sellerAccount } = await supabase
    .from("profiles")
    .select("full_name, email, phone")
    .eq("id", order.seller_id)
    .single();

  const invoiceNo = `INV-${order.id.substring(0, 8).toUpperCase()}`;
  const orderDate = new Date(order.created_at).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const buyer = (Array.isArray(order.profiles) ? order.profiles[0] : order.profiles) || {};
  const address = (Array.isArray(order.addresses) ? order.addresses[0] : order.addresses) || {};
  const sellerName = sellerProfile?.store_name || sellerAccount?.full_name || "Artisan Seller";
  const sellerEmail = sellerAccount?.email || user.email || "";
  const sellerPhone = sellerAccount?.phone || "";
  const sellerLocation = sellerProfile?.city && sellerProfile?.state ? `${sellerProfile.city}, ${sellerProfile.state}` : "India";

  const subtotal = (order.order_items || []).reduce(
    (sum: number, item: any) => sum + Number(item.quantity) * Number(item.unit_price),
    0
  );
  const shippingFee = Number(order.shipping_cost || 0);
  const giftWrapFee = Number(order.gift_wrap_cost || 0);
  const grandTotal = Number(order.total_price || subtotal + shippingFee + giftWrapFee);

  return (
    <div className="min-h-screen bg-stone-100 p-4 sm:p-8 font-sans antialiased text-stone-900">
      {/* Top Floating Action Bar (Hidden on Print) */}
      <div className="max-w-4xl mx-auto mb-6 flex items-center justify-between gap-4 print:hidden">
        <Link
          href="/dashboard/orders"
          className="inline-flex items-center gap-2 text-xs font-bold text-stone-600 hover:text-stone-900 bg-white px-4 py-2 rounded-xl border shadow-2xs transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Seller Orders
        </Link>

        <div className="flex items-center gap-3">
          <PrintInvoiceButton />
        </div>
      </div>

      {/* Main Invoice Printable Sheet Container */}
      <div className="max-w-4xl mx-auto bg-white border border-stone-200/80 rounded-2xl shadow-xl p-8 sm:p-12 relative overflow-hidden print:shadow-none print:border-none print:p-0 print:rounded-none print:bg-transparent">
        {/* Tinted Diagonal Watermark (Visible on Screen & Print) */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 opacity-[0.04]">
          <span className="text-7xl sm:text-9xl font-black font-display tracking-widest -rotate-45 text-stone-900 uppercase">
            TINTED
          </span>
        </div>

        {/* Content Sheet (Layered above Watermark) */}
        <div className="relative z-10 space-y-8">
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 border-b pb-6 border-stone-200">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-display text-2xl font-black text-indigo-950 tracking-tight">
                <Sparkles className="w-6 h-6 text-amber-500" />
                <span>TINTED</span>
              </div>
              <p className="text-xs font-medium text-stone-500 uppercase tracking-wider">
                India&apos;s Premier Artisan Marketplace
              </p>
              <p className="text-[11px] text-stone-400 font-mono">GSTIN / Registration: Exemption Registered</p>
            </div>

            <div className="sm:text-right space-y-1">
              <span className="inline-block bg-indigo-900 text-white font-black text-sm px-3.5 py-1 rounded-full uppercase tracking-wider mb-1">
                TAX INVOICE
              </span>
              <p className="text-xs font-mono font-bold text-stone-800">{invoiceNo}</p>
              <p className="text-xs text-stone-500">Date: {orderDate}</p>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold mt-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> PAYMENT CONFIRMED (PAID)
              </div>
            </div>
          </div>

          {/* Billed By & Billed To Address Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
            {/* Billed By (Seller POV) */}
            <div className="bg-stone-50/80 p-5 rounded-2xl border border-stone-200/60 space-y-2">
              <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" /> Billed & Shipped By (Seller)
              </p>
              <h3 className="font-bold text-stone-900 text-sm">{sellerName}</h3>
              <div className="space-y-0.5 text-stone-600 leading-relaxed">
                <p className="flex items-center gap-1.5"><MapPin className="w-3 h-3 text-stone-400 shrink-0" /> {sellerLocation}</p>
                {sellerEmail && <p className="flex items-center gap-1.5"><Mail className="w-3 h-3 text-stone-400 shrink-0" /> {sellerEmail}</p>}
                {sellerPhone && <p className="flex items-center gap-1.5"><Phone className="w-3 h-3 text-stone-400 shrink-0" /> {sellerPhone}</p>}
              </div>
            </div>

            {/* Billed To (Buyer) */}
            <div className="bg-stone-50/80 p-5 rounded-2xl border border-stone-200/60 space-y-2">
              <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-indigo-600" /> Billed & Delivered To (Customer)
              </p>
              <h3 className="font-bold text-stone-900 text-sm">{buyer.full_name || "Valued Customer"}</h3>
              <div className="space-y-0.5 text-stone-600 leading-relaxed">
                {buyer.email && <p className="flex items-center gap-1.5"><Mail className="w-3 h-3 text-stone-400 shrink-0" /> {buyer.email}</p>}
                {buyer.phone && <p className="flex items-center gap-1.5"><Phone className="w-3 h-3 text-stone-400 shrink-0" /> {buyer.phone}</p>}
                {address.line1 ? (
                  <p className="pt-1 text-stone-800 font-medium">
                    {address.line1}{address.line2 ? `, ${address.line2}` : ""}, {address.city}, {address.state} - {address.pincode}
                  </p>
                ) : (
                  <p className="pt-1 text-stone-400 italic">Delivery address recorded on file.</p>
                )}
              </div>
            </div>
          </div>

          {/* Itemized Order Table */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-stone-400 uppercase tracking-widest">Order Particulars</h4>
            <div className="overflow-hidden border border-stone-200 rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-100/80 text-stone-600 font-bold uppercase tracking-wider border-b border-stone-200">
                  <tr>
                    <th className="p-3 text-center w-12">#</th>
                    <th className="p-3">Item Description</th>
                    <th className="p-3 text-center w-16">Qty</th>
                    <th className="p-3 text-right w-24">Unit Price</th>
                    <th className="p-3 text-right w-28">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 text-stone-800">
                  {(order.order_items || []).map((item: any, idx: number) => {
                    const product = item.products || {};
                    const variantName = Array.isArray(item.product_variants)
                      ? item.product_variants[0]?.variant_name
                      : item.product_variants?.variant_name;
                    const lineTotal = Number(item.quantity) * Number(item.unit_price);
                    return (
                      <tr key={item.id || idx} className="hover:bg-stone-50/50">
                        <td className="p-3 text-center font-bold text-stone-500">{idx + 1}</td>
                        <td className="p-3">
                          <p className="font-bold text-stone-900">{product.title || `Item ${idx + 1}`}</p>
                          {variantName && <p className="text-[11px] text-stone-500 font-mono">Variant: {variantName}</p>}
                          {product.category && <p className="text-[11px] text-stone-400">Category: {product.category}</p>}
                        </td>
                        <td className="p-3 text-center font-semibold">{item.quantity}</td>
                        <td className="p-3 text-right font-medium">₹{Number(item.unit_price).toLocaleString("en-IN")}</td>
                        <td className="p-3 text-right font-bold">₹{lineTotal.toLocaleString("en-IN")}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Financial Summary Calculation */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-t pt-6 border-stone-200">
            <div className="space-y-2 text-xs text-stone-500 max-w-xs">
              <p className="font-bold text-stone-700 uppercase tracking-wider text-[10px]">Payment Summary</p>
              <p>Payment Mode: <strong className="text-stone-800 uppercase">Prepaid / Online (Razorpay)</strong></p>
              <p>Order Reference: <strong className="text-stone-800 font-mono">{order.id}</strong></p>
            </div>

            <div className="w-full sm:w-64 space-y-2 text-xs">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal Items:</span>
                <span className="font-semibold text-stone-900">₹{subtotal.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Shipping & Delivery:</span>
                <span className="font-semibold text-stone-900">
                  {shippingFee > 0 ? `₹${shippingFee.toLocaleString("en-IN")}` : "FREE"}
                </span>
              </div>
              {giftWrapFee > 0 && (
                <div className="flex justify-between text-stone-600">
                  <span>Gift Wrapping:</span>
                  <span className="font-semibold text-stone-900">₹{giftWrapFee.toLocaleString("en-IN")}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-600">
                <span>Taxes & GST (Included):</span>
                <span className="font-semibold text-stone-900">₹0.00</span>
              </div>
              <div className="border-t border-stone-300 pt-2 flex justify-between items-center text-sm font-extrabold text-stone-950 bg-stone-100 p-2.5 rounded-xl">
                <span>Total Amount Paid:</span>
                <span className="text-base text-indigo-950">₹{grandTotal.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          {/* Terms & Declaration Footer */}
          <div className="pt-8 border-t border-stone-200 space-y-2 text-[11px] text-stone-500 text-center">
            <p className="font-semibold text-stone-700">
              This is a computer-generated tax invoice issued via Tinted Artisan Marketplace.
            </p>
            <p>
              Thank you for supporting independent handmade artisans! For support or returns, visit <strong className="text-stone-800">www.tinted.in</strong> or email <strong className="text-stone-800">support@tinted.in</strong>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
