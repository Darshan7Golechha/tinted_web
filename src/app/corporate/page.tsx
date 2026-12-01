import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/products/supabase-product-repository";
import CorporatePageClient from "./CorporatePageClient";

interface PageProps {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}

export const metadata = {
  title: "Premium Handcrafted Corporate Gifts | Tinted",
  description: "Curated by verified Indian artisans. Bulk orders welcome, customizable branding and GST invoices included.",
};

export default async function CorporateGiftingPage({ searchParams }: PageProps) {
  const params = await searchParams;

  // Parse filters
  const page = params.page ? Math.max(1, parseInt(params.page)) : 1;
  const query = params.q || undefined;
  const corporateCategory = params.corporate_category || undefined;
  const minPrice = params.min_price ? parseFloat(params.min_price) : undefined;
  const maxPrice = params.max_price ? parseFloat(params.max_price) : undefined;
  const acceptsBranding = params.accepts_branding === "true";
  const isBulkReady = params.is_bulk_ready === "true";
  const occasion = params.occasion || undefined;

  const occasion_tags = occasion ? [occasion] : undefined;

  // Initialize DB & Fetch
  const supabase = await createServerSupabaseClient();
  const repository = new SupabaseProductRepository(supabase);

  const searchFilters = {
    minPrice,
    maxPrice,
    accepts_branding: acceptsBranding || undefined,
    is_bulk_ready: isBulkReady || undefined,
    is_corporate: true,
    corporate_category: corporateCategory,
    occasion_tags,
  };

  const { products, total } = await repository.searchProducts(
    query,
    searchFilters,
    page,
    20
  );

  const meta = {
    page,
    limit: 20,
    total_count: total,
    total_pages: Math.ceil(total / 20),
  };

  // Plain JS mapping to prevent circular references and Next.js server-to-client boundary issues
  const mappedProducts = products.map((p) => ({
    id: p.id,
    title: p.title,
    description: p.description,
    price: p.price,
    discounted_price: p.discounted_price,
    thumbnail_url: p.thumbnail_url,
    category: p.category,
    is_corporate: p.is_corporate,
    corporate_category: p.corporate_category,
    accepts_branding: p.accepts_branding,
    moq: p.moq,
  }));

  return (
    <CorporatePageClient
      initialProducts={mappedProducts}
      initialMeta={meta}
      initialFilters={{
        corporate_category: corporateCategory,
        accepts_branding: acceptsBranding,
        is_bulk_ready: isBulkReady,
        min_price: minPrice,
        max_price: maxPrice,
        occasion,
      }}
    />
  );
}
