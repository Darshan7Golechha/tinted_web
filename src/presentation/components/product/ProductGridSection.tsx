"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Package, Loader2 } from "lucide-react";
import { Product } from "@/domain/products/entities/product";
import { WishlistHeart } from "@/presentation/components/product/WishlistHeart";

import { ProductCard } from "@/presentation/components/product/ProductCard";

interface ProductGridSectionProps {
  title: string;
  subtitle: string;
  initialProducts: Product[];
  initialTotal: number;
  limit: number;
  apiPath: string; // "new-arrivals" or "trending"
  viewAllLink: string;
}

export function ProductGridSection({
  title,
  subtitle,
  initialProducts,
  initialTotal,
  limit,
  apiPath,
  viewAllLink,
}: ProductGridSectionProps) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(initialTotal);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasMore = products.length < totalCount;

  const handleLoadMore = async () => {
    if (isLoading || !hasMore) return;

    setIsLoading(true);
    setError(null);
    const nextPage = page + 1;

    try {
      const response = await fetch(`/api/browse/${apiPath}?page=${nextPage}&limit=${limit}`);
      if (!response.ok) {
        throw new Error("Failed to fetch products");
      }
      const data = await response.json();
      
      if (data.data) {
        setProducts((prev) => [...prev, ...data.data]);
        setPage(nextPage);
        if (data.meta && typeof data.meta.total_count === "number") {
          setTotalCount(data.meta.total_count);
        }
      }
    } catch (err: any) {
      console.error(`Error loading more ${title}:`, err);
      setError("Failed to load more products. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="flex items-start sm:items-end justify-between gap-3 border-b border-[#F0E6DA] pb-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl md:text-2xl font-bold text-[#332A24] font-display">{title}</h2>
          <p className="text-xs md:text-sm text-[#7D6E65] line-clamp-2 sm:line-clamp-none">{subtitle}</p>
        </div>
        <Link href={viewAllLink} className="text-[#C04A28] text-xs md:text-sm font-bold flex items-center gap-1 shrink-0 whitespace-nowrap hover:underline pt-0.5 sm:pt-0">
          View all products →
        </Link>
      </div>

      {products.length > 0 ? (
        <div className="space-y-8">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6 md:gap-8">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {error && (
            <p className="text-center text-xs text-red-500 font-medium">{error}</p>
          )}

          {hasMore && (
            <div className="flex justify-center pt-4">
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={isLoading}
                className="inline-flex items-center justify-center gap-2 min-w-[140px] px-6 py-3 border border-gray-250 bg-white hover:bg-gray-50 text-gray-800 text-xs font-bold rounded-xl shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary/20 active:scale-[0.98] disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-gray-500" />
                    <span>Loading...</span>
                  </>
                ) : (
                  <span>See More</span>
                )}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-16 bg-gray-50 border border-dashed rounded-2xl">
          <Package className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-gray-900">No treasures available yet</h3>
          <p className="text-xs text-gray-500 mt-1">Check back later or browse all collections!</p>
        </div>
      )}
    </section>
  );
}
