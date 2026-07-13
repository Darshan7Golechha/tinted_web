import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseWishlistRepository } from "@/infrastructure/wishlist/supabase-wishlist-repository";
import { SupabaseProductRepository } from "@/infrastructure/products/supabase-product-repository";
import { SupabaseCartRepository } from "@/infrastructure/cart/supabase-cart-repository";
import { MoveToCart } from "@/application/wishlist/use-cases/MoveToCart";

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: wishlistId } = await params;
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { productId } = body;

    if (!productId) {
      return NextResponse.json({ error: "productId is required." }, { status: 400 });
    }

    const wishlistRepository = new SupabaseWishlistRepository(supabase);
    const productRepository = new SupabaseProductRepository(supabase);
    const cartRepository = new SupabaseCartRepository(supabase);

    const moveToCartUseCase = new MoveToCart(
      wishlistRepository,
      productRepository,
      cartRepository
    );

    await moveToCartUseCase.execute({
      wishlistId,
      productId,
      buyerId: user.id,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[POST /api/wishlists/[id]/move-to-cart] Error:", error.message);
    let status = 500;
    if (error.name === "ValidationError" || error.name === "NotFoundError") {
      status = error.name === "NotFoundError" ? 404 : 400;
    }
    return NextResponse.json({ error: error.message }, { status });
  }
}
