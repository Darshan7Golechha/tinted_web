import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabasePaymentRepository } from "@/infrastructure/payments/supabase-payment-repository";
import { SupabaseCheckoutSessionRepository } from "@/infrastructure/cart/supabase-checkout-session-repository";
import { CreatePaymentOrder } from "@/application/payments/use-cases/CreatePaymentOrder";
import { ValidationError, NotFoundError } from "@/domain/shared/errors";

export async function POST(request: Request) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          error: {
            code: "UNAUTHORIZED",
            message: "Please sign in to proceed with payment.",
          },
        },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const body = await request.json();
    const { checkout_session_id } = body;

    if (!checkout_session_id) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Checkout session ID is required.",
          },
        },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }

    const paymentRepository = new SupabasePaymentRepository(supabase);
    const checkoutSessionRepository = new SupabaseCheckoutSessionRepository(
      supabase
    );

    const useCase = new CreatePaymentOrder(
      paymentRepository,
      checkoutSessionRepository
    );

    const result = await useCase.execute({
      checkoutSessionId: checkout_session_id,
      buyerId: user.id,
    });

    return NextResponse.json(
      {
        data: {
          razorpay_order_id: result.razorpayOrderId,
          amount_paise: result.amountPaise,
          currency: result.currency,
          key_id: result.keyId,
        },
      },
      { status: 201, headers: { "X-Request-ID": requestId } }
    );
  } catch (error: any) {
    if (error instanceof ValidationError) {
      const isExpiry = error.message.toLowerCase().includes("expired");
      return NextResponse.json(
        {
          error: {
            code: isExpiry ? "SESSION_EXPIRED" : "VALIDATION_ERROR",
            message: error.message,
          },
        },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }
    if (error instanceof NotFoundError) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: error.message } },
        { status: 404, headers: { "X-Request-ID": requestId } }
      );
    }

    console.error("[API Create Payment Order] Error:", error);
    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "Failed to create payment order.",
        },
      },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
