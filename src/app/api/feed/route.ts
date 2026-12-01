import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { GetHomeFeed } from "@/application/discovery/use-cases/GetHomeFeed";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const cursor = searchParams.get("cursor") || undefined;
    const limitParam = searchParams.get("limit");
    const limit = limitParam ? parseInt(limitParam) : 20;

    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    const useCase = new GetHomeFeed(supabase);
    const result = await useCase.execute({
      userId: user?.id,
      cursor,
      limit,
    });

    const response = NextResponse.json(result);

    // Caching headers:
    // Guest feed: cache 2 mins (120s)
    // Authenticated user feed: cache 5 mins (300s) private
    if (user) {
      response.headers.set("Cache-Control", "private, max-age=300");
    } else {
      response.headers.set("Cache-Control", "public, s-maxage=120, stale-while-revalidate=60");
    }

    return response;
  } catch (error: any) {
    console.error("[API Feed] Error fetching home feed:", error);
    return NextResponse.json(
      { error: error.message || "Failed to load feed" },
      { status: 500 }
    );
  }
}
