import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { GetSuggestions } from "@/application/discovery/use-cases/GetSuggestions";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q") || "";
    const isCorporateParam = searchParams.get("is_corporate");
    const isCorporate = isCorporateParam === "true" ? true : isCorporateParam === "false" ? false : undefined;

    if (query.trim().length < 2) {
      return NextResponse.json({ products: [], stores: [] });
    }

    const supabase = await createServerSupabaseClient();
    const useCase = new GetSuggestions(supabase);
    const result = await useCase.execute(query, isCorporate);

    const response = NextResponse.json(result);
    // Cache suggestions for 5 mins
    response.headers.set("Cache-Control", "public, s-maxage=300, stale-while-revalidate=60");
    return response;
  } catch (error: any) {
    console.error("[API Suggestions] Error generating autocomplete:", error);
    return NextResponse.json(
      { error: error.message || "Failed to load suggestions" },
      { status: 500 }
    );
  }
}
