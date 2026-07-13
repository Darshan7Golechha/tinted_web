import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseWishlistRepository } from "@/infrastructure/wishlist/supabase-wishlist-repository";
import { AddToWishlist } from "@/application/wishlist/use-cases/AddToWishlist";
import { RemoveFromWishlist } from "@/application/wishlist/use-cases/RemoveFromWishlist";

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const repository = new SupabaseWishlistRepository(supabase);
    // Verify owner first
    const wishlist = await repository.getWishlistById(id, user.id);
    if (!wishlist) {
      return NextResponse.json({ error: "Wishlist not found." }, { status: 404 });
    }

    const items = await repository.getWishlistItems(id);
    return NextResponse.json({ data: items });
  } catch (error: any) {
    console.error("[GET /api/wishlists/[id]/items] Error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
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

    const repository = new SupabaseWishlistRepository(supabase);
    const addToWishlistUseCase = new AddToWishlist(repository);
    const item = await addToWishlistUseCase.execute({
      wishlistId: id,
      productId,
      buyerId: user.id,
    });

    return NextResponse.json({ data: item });
  } catch (error: any) {
    console.error("[POST /api/wishlists/[id]/items] Error:", error.message);
    let status = 500;
    if (error.name === "ValidationError" || error.name === "NotFoundError" || error.name === "ConflictError") {
      status = error.name === "NotFoundError" ? 404 : 400;
    }
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId");

    if (!productId) {
      return NextResponse.json({ error: "productId is required." }, { status: 400 });
    }

    const repository = new SupabaseWishlistRepository(supabase);
    const removeFromWishlistUseCase = new RemoveFromWishlist(repository);
    await removeFromWishlistUseCase.execute({
      wishlistId: id,
      productId,
      buyerId: user.id,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[DELETE /api/wishlists/[id]/items] Error:", error.message);
    const status = error.name === "NotFoundError" ? 404 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}
