import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/products/supabase-product-repository";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug?: string[] }> }
) {
  try {
    const resolvedParams = await params;
    const slug = resolvedParams.slug;
    
    if (!slug || slug.length === 0) {
      return NextResponse.json({ error: "Invalid browse route" }, { status: 400 });
    }

    const type = slug[0];
    const value = slug[1] ? decodeURIComponent(slug[1]) : undefined;

    const { searchParams } = new URL(request.url);
    const pageParam = searchParams.get("page");
    const limitParam = searchParams.get("limit");
    const page = pageParam ? Math.max(1, parseInt(pageParam)) : 1;
    const limit = limitParam ? Math.min(50, Math.max(1, parseInt(limitParam))) : 20;

    const supabase = await createServerSupabaseClient();
    const repository = new SupabaseProductRepository(supabase);

    const searchFilters: any = {};

    switch (type) {
      case "occasion":
        if (!value) return NextResponse.json({ error: "Occasion tag required" }, { status: 400 });
        searchFilters.occasion_tags = [value];
        break;
      case "category":
        if (!value) return NextResponse.json({ error: "Category value required" }, { status: 400 });
        searchFilters.category = value;
        break;
      case "under-500":
        searchFilters.maxPrice = 500;
        break;
      case "new-arrivals":
        searchFilters.sortBy = "newest";
        break;
      case "trending":
        searchFilters.sortBy = "popular";
        break;
      case "verified-sellers":
        searchFilters.sellerType = "verified";
        break;
      case "recipient":
        if (!value) return NextResponse.json({ error: "Recipient type required" }, { status: 400 });
        // Recipient filter can map to tags or custom recipient tags inside products
        // Standard recipient values: her, him, couple, parents, colleague, kid, anyone
        searchFilters.occasion_tags = [value];
        break;
      default:
        return NextResponse.json({ error: "Invalid browse collection type" }, { status: 404 });
    }

    const result = await repository.searchProducts(undefined, searchFilters, page, limit);

    return NextResponse.json({
      data: result.products,
      meta: {
        page,
        limit,
        total_count: result.total,
        total_pages: Math.ceil(result.total / limit),
      },
      collection: { type, value },
    });
  } catch (error: any) {
    console.error("[API Browse] Error loading collection:", error);
    return NextResponse.json(
      { error: error.message || "Failed to load collection" },
      { status: 500 }
    );
  }
}
