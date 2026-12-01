import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/products/supabase-product-repository";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    // 1. Parse Pagination
    const pageParam = searchParams.get("page");
    const limitParam = searchParams.get("limit");
    const page = pageParam ? Math.max(1, parseInt(pageParam)) : 1;
    const limit = limitParam ? Math.min(50, Math.max(1, parseInt(limitParam))) : 20;

    // 2. Parse corporate filters & search query
    const query = searchParams.get("q") || undefined;
    const category = searchParams.get("category") || undefined;
    const productType = searchParams.get("product_type") || undefined;
    const occasion = searchParams.get("occasion") || undefined;
    const recipient = searchParams.get("recipient") || undefined;
    
    // Custom logic: Recipient filters can be translated to search query tags or mapped
    const occasion_tags = occasion ? [occasion] : undefined;
    if (recipient && occasion_tags) {
      occasion_tags.push(recipient);
    } else if (recipient) {
      // If only recipient filter, treat it as a tag
      // occasion_tags = [recipient]
    }

    const minPriceParam = searchParams.get("min_price");
    const maxPriceParam = searchParams.get("max_price");
    const minPrice = minPriceParam ? parseFloat(minPriceParam) : undefined;
    const maxPrice = maxPriceParam ? parseFloat(maxPriceParam) : undefined;

    const acceptsBranding = searchParams.get("accepts_branding") === "true";
    const isBulkReady = searchParams.get("is_bulk_ready") === "true";
    const corporateCategory = searchParams.get("corporate_category") || undefined;

    // 3. Initialize repository
    const supabase = await createServerSupabaseClient();
    const repository = new SupabaseProductRepository(supabase);

    const searchFilters = {
      category,
      occasion_tags,
      minPrice,
      maxPrice,
      productType,
      accepts_branding: acceptsBranding || undefined,
      is_bulk_ready: isBulkReady || undefined,
      is_corporate: true,
      corporate_category: corporateCategory || undefined,
    };

    // 4. Query products
    const result = await repository.searchProducts(
      query,
      searchFilters,
      page,
      limit
    );

    const totalCount = result.total;
    const totalPages = Math.ceil(totalCount / limit);

    return NextResponse.json({
      data: result.products,
      meta: {
        page,
        limit,
        total_count: totalCount,
        total_pages: totalPages,
      },
      filters_applied: searchFilters,
    }, {
      headers: {
        "Cache-Control": "s-maxage=120",
      }
    });
  } catch (error: any) {
    console.error("[API Corporate Browse] Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to load corporate items" },
      { status: 500 }
    );
  }
}
