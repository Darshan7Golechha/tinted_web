import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseWishlistRepository } from "@/infrastructure/wishlist/supabase-wishlist-repository";
import { GetWishlists } from "@/application/wishlist/use-cases/GetWishlists";
import { CreateWishlist } from "@/application/wishlist/use-cases/CreateWishlist";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const repository = new SupabaseWishlistRepository(supabase);
    const getWishlistsUseCase = new GetWishlists(repository);
    const lists = await getWishlistsUseCase.execute({ buyerId: user.id });

    return NextResponse.json({ data: lists });
  } catch (error: any) {
    console.error("[GET /api/wishlists] Error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { name } = body;

    const repository = new SupabaseWishlistRepository(supabase);
    const createWishlistUseCase = new CreateWishlist(repository);
    const list = await createWishlistUseCase.execute({
      buyerId: user.id,
      name: name || "",
    });

    return NextResponse.json({ data: list });
  } catch (error: any) {
    console.error("[POST /api/wishlists] Error:", error.message);
    const status = error.name === "ValidationError" ? 400 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}
