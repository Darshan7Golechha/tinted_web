import { SupabaseClient } from "@supabase/supabase-js";

export interface SuggestionsResult {
  products: string[];
  stores: string[];
}

export class GetSuggestions {
  constructor(private readonly supabase: SupabaseClient) {}

  async execute(query: string, isCorporate?: boolean): Promise<SuggestionsResult> {
    if (!query || query.trim().length < 2) {
      return { products: [], stores: [] };
    }

    const cleanQuery = query.trim();

    let productQuery = this.supabase
      .from("products")
      .select("title")
      .eq("is_published", true)
      .eq("is_archived", false)
      .ilike("title", `%${cleanQuery}%`);

    if (isCorporate !== undefined) {
      productQuery = productQuery.eq("is_corporate", isCorporate);
    }

    const { data: products } = await productQuery.limit(4);

    // 2. Fetch matching store names
    const { data: stores } = await this.supabase
      .from("seller_profiles")
      .select("store_name")
      .ilike("store_name", `%${cleanQuery}%`)
      .limit(4);

    return {
      products: (products || []).map(p => p.title),
      stores: (stores || []).map(s => s.store_name),
    };
  }
}
