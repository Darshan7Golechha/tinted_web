import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/products/supabase-product-repository";
import { SearchContainer } from "./SearchContainer";

export const metadata = {
  title: "Search Treasures | Tinted",
};

interface SearchPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : undefined;
  const category = typeof params.category === "string" ? params.category : undefined;
  
  const minPriceVal = typeof params.min_price === "string" ? params.min_price : undefined;
  const maxPriceVal = typeof params.max_price === "string" ? params.max_price : undefined;
  const minPrice = minPriceVal ? parseFloat(minPriceVal) : undefined;
  const maxPrice = maxPriceVal ? parseFloat(maxPriceVal) : undefined;

  const productType = typeof params.product_type === "string" ? params.product_type : undefined;
  const sellerType = typeof params.seller_type === "string" ? params.seller_type : undefined;
  const city = typeof params.city === "string" ? params.city : undefined;
  const sort = typeof params.sort === "string" ? params.sort : "relevance";
  const pageVal = typeof params.page === "string" ? parseInt(params.page, 10) : 1;
  const page = isNaN(pageVal) || pageVal < 1 ? 1 : pageVal;

  const supabase = await createServerSupabaseClient();
  const repository = new SupabaseProductRepository(supabase);

  const filters = {
    category,
    minPrice,
    maxPrice,
    productType,
    sellerType,
    city,
    sortBy: sort,
  };

  const result = await repository.searchProducts(q, filters, page, 20);

  return (
    <SearchContainer
      initialProducts={result.products}
      initialTotal={result.total}
      initialSellerRibbon={result.sellerRibbon}
      initialFilters={filters}
      initialQuery={q}
    />
  );
}
