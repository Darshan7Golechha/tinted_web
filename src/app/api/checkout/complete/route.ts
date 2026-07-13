import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseOrderRepository } from "@/infrastructure/orders/supabase-order-repository";
import { SupabaseCheckoutSessionRepository } from "@/infrastructure/cart/supabase-checkout-session-repository";
import { SupabaseCartRepository } from "@/infrastructure/cart/supabase-cart-repository";
import { PlaceOrder } from "@/application/orders/use-cases/PlaceOrder";
import { ValidationError, NotFoundError } from "@/domain/shared/errors";

export async function POST(request: Request) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to complete checkout." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const body = await request.json();
    const { checkout_session_id } = body;

    if (!checkout_session_id) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Checkout session ID is required." } },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }

    const orderRepository = new SupabaseOrderRepository(supabase);
    const checkoutSessionRepository = new SupabaseCheckoutSessionRepository(supabase);
    const cartRepository = new SupabaseCartRepository(supabase);

    const useCase = new PlaceOrder(
      orderRepository,
      checkoutSessionRepository,
      cartRepository
    );

    const orders = await useCase.execute({
      checkoutSessionId: checkout_session_id,
      buyerId: user.id,
    });

    return NextResponse.json(
      { data: { success: true, orders } },
      { status: 201, headers: { "X-Request-ID": requestId } }
    );
  } catch (error: any) {
    if (error instanceof ValidationError) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: error.message } },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }
    if (error instanceof NotFoundError) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: error.message } },
        { status: 404, headers: { "X-Request-ID": requestId } }
      );
    }

    console.error("[API Checkout Complete POST] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: error.message || "Failed to complete order." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
