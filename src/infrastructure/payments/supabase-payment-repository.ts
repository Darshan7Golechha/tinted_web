import { SupabaseClient } from "@supabase/supabase-js";
import { PaymentRepository } from "@/domain/payments/repositories/PaymentRepository";
import { Payment, PaymentStatus } from "@/domain/payments/entities/Payment";

export class SupabasePaymentRepository implements PaymentRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  private mapToDomain(row: any): Payment {
    return {
      id: row.id,
      orderId: row.order_id,
      checkoutSessionId: row.checkout_session_id,
      buyerId: row.buyer_id,
      razorpayOrderId: row.razorpay_order_id,
      razorpayPaymentId: row.razorpay_payment_id,
      razorpaySignature: row.razorpay_signature,
      amountPaise: row.amount_paise,
      currency: row.currency,
      status: row.status as PaymentStatus,
      failureReason: row.failure_reason,
      capturedAt: row.captured_at ? new Date(row.captured_at) : null,
      expiresAt: row.expires_at ? new Date(row.expires_at) : null,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }

  async createPaymentRecord(params: {
    checkoutSessionId: string;
    buyerId: string;
    razorpayOrderId: string;
    amountPaise: number;
    currency: string;
    expiresAt: Date | null;
  }): Promise<Payment> {
    const { data, error } = await this.supabase
      .from("payments")
      .insert({
        checkout_session_id: params.checkoutSessionId,
        buyer_id: params.buyerId,
        razorpay_order_id: params.razorpayOrderId,
        amount_paise: params.amountPaise,
        currency: params.currency,
        status: "created",
        expires_at: params.expiresAt?.toISOString() ?? null,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create payment record: ${error.message}`);
    }

    return this.mapToDomain(data);
  }

  async getByRazorpayOrderId(
    razorpayOrderId: string
  ): Promise<Payment | null> {
    const { data, error } = await this.supabase
      .from("payments")
      .select("*")
      .eq("razorpay_order_id", razorpayOrderId)
      .single();

    if (error || !data) return null;
    return this.mapToDomain(data);
  }

  async getByRazorpayPaymentId(
    razorpayPaymentId: string
  ): Promise<Payment | null> {
    const { data, error } = await this.supabase
      .from("payments")
      .select("*")
      .eq("razorpay_payment_id", razorpayPaymentId)
      .single();

    if (error || !data) return null;
    return this.mapToDomain(data);
  }

  async getActivePaymentForSession(
    checkoutSessionId: string
  ): Promise<Payment | null> {
    const { data, error } = await this.supabase
      .from("payments")
      .select("*")
      .eq("checkout_session_id", checkoutSessionId)
      .in("status", ["created", "authorized"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;
    return this.mapToDomain(data);
  }

  async markAuthorized(
    razorpayOrderId: string,
    razorpayPaymentId: string
  ): Promise<void> {
    const { error } = await this.supabase
      .from("payments")
      .update({
        status: "authorized",
        razorpay_payment_id: razorpayPaymentId,
      })
      .eq("razorpay_order_id", razorpayOrderId);

    if (error) {
      throw new Error(`Failed to mark payment authorized: ${error.message}`);
    }
  }

  async markCaptured(
    razorpayPaymentId: string,
    razorpayOrderId: string,
    signature: string
  ): Promise<Payment> {
    const { data, error } = await this.supabase
      .from("payments")
      .update({
        status: "captured",
        razorpay_payment_id: razorpayPaymentId,
        razorpay_signature: signature,
        captured_at: new Date().toISOString(),
      })
      .eq("razorpay_order_id", razorpayOrderId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to mark payment captured: ${error.message}`);
    }

    return this.mapToDomain(data);
  }

  async markFailed(razorpayOrderId: string, reason: string): Promise<void> {
    const { error } = await this.supabase
      .from("payments")
      .update({
        status: "failed",
        failure_reason: reason,
      })
      .eq("razorpay_order_id", razorpayOrderId);

    if (error) {
      throw new Error(`Failed to mark payment failed: ${error.message}`);
    }
  }

  async markExpired(paymentId: string): Promise<void> {
    const { error } = await this.supabase
      .from("payments")
      .update({
        status: "expired",
        failure_reason: "Payment expired",
      })
      .eq("id", paymentId);

    if (error) {
      throw new Error(`Failed to mark payment expired: ${error.message}`);
    }
  }

  async updateOrderId(paymentId: string, orderId: string): Promise<void> {
    const { error } = await this.supabase
      .from("payments")
      .update({ order_id: orderId })
      .eq("id", paymentId);

    if (error) {
      throw new Error(`Failed to update payment order_id: ${error.message}`);
    }
  }
}
