import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseCartRepository } from "@/infrastructure/cart/supabase-cart-repository";
import { SupabaseProductRepository } from "@/infrastructure/products/supabase-product-repository";
import { GetCart } from "@/application/cart/use-cases/GetCart";
import { AddToCart } from "@/application/cart/use-cases/AddToCart";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";

export async function GET(request: Request) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to view your cart." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("is_active")
      .eq("id", user.id)
      .single();

    if (!profile || !profile.is_active) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Your account is suspended." } },
        { status: 403, headers: { "X-Request-ID": requestId } }
      );
    }

    const cartRepository = new SupabaseCartRepository(supabase);
    const productRepository = new SupabaseProductRepository(supabase);
    const useCase = new GetCart(cartRepository, productRepository, supabase);

    const cartSummary = await useCase.execute(user.id);

    return NextResponse.json(
      { data: cartSummary },
      { status: 200, headers: { "X-Request-ID": requestId } }
    );
  } catch (error: any) {
    console.error("[API Cart GET] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to retrieve cart." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}

export async function POST(request: Request) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to manage your cart." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .single();

    if (!profile || !profile.is_active) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Your account is suspended." } },
        { status: 403, headers: { "X-Request-ID": requestId } }
      );
    }

    const body = await request.json();
    const product_id = body.product_id || body.productId;
    const variant_id = body.variant_id || body.variantId;
    const quantity = body.quantity;

    if (!product_id) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Product ID is required." } },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }

    const cartRepository = new SupabaseCartRepository(supabase);
    const productRepository = new SupabaseProductRepository(supabase);
    const useCase = new AddToCart(cartRepository, productRepository);

    const cartItem = await useCase.execute(
      user.id,
      profile.role,
      product_id,
      variant_id || null,
      quantity ?? 1
    );

    // Fetch total items count for the cart metadata response
    const cart = await cartRepository.getCart(user.id);
    const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

    return NextResponse.json(
      {
        data: cartItem,
        meta: { cart_count: cartCount }
      },
      { status: 201, headers: { "X-Request-ID": requestId } }
    );
  } catch (error: any) {
    if (error instanceof ValidationError) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: error.message } },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: error.message } },
        { status: 403, headers: { "X-Request-ID": requestId } }
      );
    }
    if (error instanceof NotFoundError) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: error.message } },
        { status: 404, headers: { "X-Request-ID": requestId } }
      );
    }

    console.error("[API Cart POST] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: error.message || "Failed to add item to cart." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
