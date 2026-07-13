import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseWishlistRepository } from "@/infrastructure/wishlist/supabase-wishlist-repository";
import { GetSharedGiftList } from "@/application/wishlist/use-cases/GetSharedGiftList";

interface RouteParams {
  params: Promise<{
    token: string;
  }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { token } = await params;
    const supabase = await createServerSupabaseClient();
    const repository = new SupabaseWishlistRepository(supabase);
    const getSharedGiftListUseCase = new GetSharedGiftList(repository);

    const giftList = await getSharedGiftListUseCase.execute({ shareToken: token });

    return NextResponse.json({ data: giftList });
  } catch (error: any) {
    console.error("[GET /api/giftlist/[token]] Error:", error.message);
    const status = error.name === "NotFoundError" ? 404 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}
