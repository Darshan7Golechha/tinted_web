import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseCartRepository } from "@/infrastructure/cart/supabase-cart-repository";
import { SupabaseProductRepository } from "@/infrastructure/products/supabase-product-repository";
import { SupabaseAddressRepository } from "@/infrastructure/cart/supabase-address-repository";
import { SupabaseCheckoutSessionRepository } from "@/infrastructure/cart/supabase-checkout-session-repository";
import { ProceedToCheckout } from "@/application/cart/use-cases/ProceedToCheckout";
import { ValidationError } from "@/domain/shared/errors";

export async function POST(request: Request) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to proceed to checkout." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const body = await request.json();
    const { address_id, gift_options } = body;

    if (!address_id) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Address ID is required to checkout." } },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }

    const cartRepository = new SupabaseCartRepository(supabase);
    const productRepository = new SupabaseProductRepository(supabase);
    const addressRepository = new SupabaseAddressRepository(supabase);
    const checkoutSessionRepository = new SupabaseCheckoutSessionRepository(supabase);

    const useCase = new ProceedToCheckout(
      cartRepository,
      productRepository,
      addressRepository,
      checkoutSessionRepository,
      supabase
    );

    const session = await useCase.execute({
      buyerId: user.id,
      addressId: address_id,
      giftOptions: gift_options || null,
    });

    return NextResponse.json(
      { data: session },
      { status: 201, headers: { "X-Request-ID": requestId } }
    );
  } catch (error: any) {
    if (error instanceof ValidationError) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: error.message } },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }

    console.error("[API Checkout Session POST] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: error.message || "Failed to initialize checkout." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
