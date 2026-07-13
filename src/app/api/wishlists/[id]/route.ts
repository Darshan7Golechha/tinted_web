import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseWishlistRepository } from "@/infrastructure/wishlist/supabase-wishlist-repository";
import { DeleteWishlist } from "@/application/wishlist/use-cases/DeleteWishlist";
import { ToggleWishlistPrivacy } from "@/application/wishlist/use-cases/ToggleWishlistPrivacy";

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { name, isPublic } = body;

    const repository = new SupabaseWishlistRepository(supabase);

    let result;
    if (isPublic !== undefined) {
      const togglePrivacyUseCase = new ToggleWishlistPrivacy(repository);
      result = await togglePrivacyUseCase.execute({
        wishlistId: id,
        buyerId: user.id,
        isPublic,
      });
    } else if (name !== undefined) {
      const trimmedName = name.trim();
      if (!trimmedName) {
        return NextResponse.json({ error: "Wishlist name is required." }, { status: 400 });
      }
      result = await repository.updateWishlist(id, user.id, { name: trimmedName });
    } else {
      return NextResponse.json({ error: "No updates provided." }, { status: 400 });
    }

    return NextResponse.json({ data: result });
  } catch (error: any) {
    console.error("[PATCH /api/wishlists/[id]] Error:", error.message);
    const status = error.name === "ValidationError" ? 400 : 500;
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

    const repository = new SupabaseWishlistRepository(supabase);
    const deleteWishlistUseCase = new DeleteWishlist(repository);
    await deleteWishlistUseCase.execute({
      wishlistId: id,
      buyerId: user.id,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[DELETE /api/wishlists/[id]] Error:", error.message);
    const status = error.name === "ValidationError" ? 400 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}
