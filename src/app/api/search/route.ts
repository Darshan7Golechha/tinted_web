import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/products/supabase-product-repository";
import { SearchProductsUseCase, SearchFilters } from "@/application/products/use-cases/search-products-use-case";
import { LogSearch } from "@/application/discovery/use-cases/LogSearch";

import { PRODUCT_CATEGORIES } from "@/domain/shared/constants";

const POPULAR_CATEGORIES = PRODUCT_CATEGORIES.slice(0, 6);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    // 1. Parse & Sanitize Search Term
    const query = searchParams.get("q") || undefined;
    if (query && (query.length < 1 || query.length > 200)) {
      return NextResponse.json(
        { error: "Search query must be between 1 and 200 characters" },
        { status: 400 }
      );
    }

    // 2. Parse Pagination
    const pageParam = searchParams.get("page");
    const limitParam = searchParams.get("limit");
    const page = pageParam ? Math.max(1, parseInt(pageParam)) : 1;
    const limit = limitParam ? Math.min(50, Math.max(1, parseInt(limitParam))) : 20;

    // 3. Parse Filters
    const category = searchParams.get("category") || undefined;
    const occasion = searchParams.get("occasion");
    const occasion_tags = occasion ? [occasion] : undefined;
    
    const minPriceParam = searchParams.get("min_price");
    const maxPriceParam = searchParams.get("max_price");
    const minPrice = minPriceParam ? parseFloat(minPriceParam) : undefined;
    const maxPrice = maxPriceParam ? parseFloat(maxPriceParam) : undefined;

    const productType = searchParams.get("product_type") || undefined;
    const sellerTypeParam = searchParams.get("seller_type");
    const sellerType = (sellerTypeParam === "verified" || sellerTypeParam === "bulk_ready")
      ? sellerTypeParam
      : "any";

    const rating = searchParams.get("rating") || undefined;
    const city = searchParams.get("city") || undefined;
    const sortParam = searchParams.get("sort") || "relevance";
    const sortBy = ["relevance", "price_asc", "price_desc", "newest", "popular"].includes(sortParam)
      ? (sortParam as SearchFilters["sortBy"])
      : "relevance";

    const filters: SearchFilters = {
      category,
      occasion_tags,
      minPrice,
      maxPrice,
      productType,
      sellerType,
      rating: (rating === "4+" || rating === "3+" || rating === "any") ? rating : undefined,
      city,
      sortBy,
    };

    // 4. Initialize Use Case
    const supabase = await createServerSupabaseClient();
    const repository = new SupabaseProductRepository(supabase);
    const searchUseCase = new SearchProductsUseCase(repository);

    const result = await searchUseCase.execute(query, filters, page, limit);

    const totalCount = result.total;
    const totalPages = Math.ceil(totalCount / limit);

    // 5. Fire-and-forget Search Logging
    if (query && query.trim().length > 0) {
      const { data: { user } } = await supabase.auth.getUser();
      const logger = new LogSearch(supabase);
      
      // Execute asynchronously (don't block the HTTP response)
      logger.execute({
        query: query.trim(),
        userId: user?.id,
        resultCount: totalCount,
        filtersApplied: filters,
      });
    }

    // 6. Handle Empty State
    let suggestions: string[] | undefined = undefined;
    if (totalCount === 0) {
      suggestions = POPULAR_CATEGORIES;
    }

    return NextResponse.json({
      data: result.products,
      meta: {
        page,
        limit,
        total_count: totalCount,
        total_pages: totalPages,
      },
      filters_applied: filters,
      seller_ribbon: result.sellerRibbon || [],
      suggestions,
    });
  } catch (error: any) {
    console.error("[API Search] Error performing product search:", error);
    return NextResponse.json(
      { error: error.message || "Failed to execute search" },
      { status: 500 }
    );
  }
}
