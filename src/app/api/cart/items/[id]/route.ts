import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseCartRepository } from "@/infrastructure/cart/supabase-cart-repository";
import { SupabaseProductRepository } from "@/infrastructure/products/supabase-product-repository";
import { UpdateCartItemQuantity } from "@/application/cart/use-cases/UpdateCartItemQuantity";
import { RemoveFromCart } from "@/application/cart/use-cases/RemoveFromCart";
import { ValidationError, NotFoundError } from "@/domain/shared/errors";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();
  const { id: itemId } = await params;

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to update your cart." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const body = await request.json();
    const { quantity } = body;

    if (quantity === undefined) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Quantity is required." } },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }

    const cartRepository = new SupabaseCartRepository(supabase);
    const productRepository = new SupabaseProductRepository(supabase);
    const useCase = new UpdateCartItemQuantity(cartRepository, productRepository);

    const updatedItem = await useCase.execute(user.id, itemId, quantity);

    return NextResponse.json(
      { data: updatedItem },
      { status: 200, headers: { "X-Request-ID": requestId } }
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

    console.error("[API Cart Item PATCH] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to update quantity." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();
  const { id: itemId } = await params;

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to update your cart." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const cartRepository = new SupabaseCartRepository(supabase);
    const useCase = new RemoveFromCart(cartRepository);

    await useCase.execute(user.id, itemId);

    return NextResponse.json(
      { data: { success: true } },
      { status: 200, headers: { "X-Request-ID": requestId } }
    );
  } catch (error: any) {
    if (error instanceof NotFoundError) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: error.message } },
        { status: 404, headers: { "X-Request-ID": requestId } }
      );
    }

    console.error("[API Cart Item DELETE] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to remove item from cart." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
