"use server";

import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/products/supabase-product-repository";
import { SearchProductsUseCase, SearchFilters } from "@/application/products/use-cases/search-products-use-case";
import { Product } from "@/domain/products/entities/product";

export async function searchProductsAction(query?: string, filters?: SearchFilters, page: number = 1): Promise<{ success: boolean; products: Product[]; total: number; error?: string }> {
  try {
    const supabase = await createServerSupabaseClient();
    const repository = new SupabaseProductRepository(supabase);
    const useCase = new SearchProductsUseCase(repository);

    const result = await useCase.execute(query, filters, page);
    return { success: true, products: result.products, total: result.total };
  } catch (error: any) {
    console.error("Product search error:", error);
    return { success: false, products: [], total: 0, error: error.message };
  }
}
