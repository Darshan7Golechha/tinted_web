import Link from "next/link";
import { ArrowRight, Sparkles, Heart, ShoppingBag, ShieldCheck, Gift, Edit3, Star, ChevronRight } from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/products/supabase-product-repository";
import { CategorySlider } from "@/presentation/components/category/CategorySlider";
import { ProductGridSection } from "@/presentation/components/product/ProductGridSection";
import { HeroCarousel } from "@/presentation/components/layout/HeroCarousel";
import { CATEGORY_METADATA } from "@/domain/shared/constants";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let newArrivals: any[] = [];
  let newArrivalsTotal = 0;
  let trendingNow: any[] = [];
  let trendingTotal = 0;

  try {
    const supabase = await createServerSupabaseClient();
    const repository = new SupabaseProductRepository(supabase);
    
    // New Arrivals: Limit to 10
    const newArrivalsResult = await repository.searchProducts(undefined, { sortBy: "newest" }, 1, 10);
    newArrivals = newArrivalsResult.products || [];
    newArrivalsTotal = newArrivalsResult.total || 0;

    // Trending Now: Limit to 20
    const trendingResult = await repository.searchProducts(undefined, { sortBy: "relevance" }, 1, 20);
    trendingNow = trendingResult.products || [];
    trendingTotal = trendingResult.total || 0;
  } catch (err) {
    console.error("Failed to fetch products for homepage:", err);
  }

  // Top featured canonical categories matching seller product creation options
  const featuredCategories = [
    "Home Decor",
    "Jewelry",
    "Apparel",
    "Art & Collectibles",
    "Bath & Beauty",
    "Bags & Purses",
    "Toys & Games",
    "Stationery",
  ] as const;

  const categories = featuredCategories.map((name) => ({
    name,
    image: CATEGORY_METADATA[name]?.image || "",
  }));

  return (
    <div className="bg-[#FAF7F2] min-h-screen text-[#332A24] space-y-12 pb-20">
      <style dangerouslySetInnerHTML={{__html: `
        .scrollbar-none::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-none {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}} />

      {/* Edge-to-Edge Integrated Auto-Sliding Hero Carousel */}
      <HeroCarousel />

      {/* Integrated Edge-to-Edge Shop by Category Section */}
      <section className="w-full py-8 border-b border-[#EFE6DC]/60">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
          <CategorySlider categories={categories} />
        </div>
      </section>

      {/* New Arrivals Product Section with Pagination */}
      <ProductGridSection
        title="New Arrivals ✨"
        subtitle="Freshly crafted creations from our master artisans."
        initialProducts={newArrivals}
        initialTotal={newArrivalsTotal}
        limit={10}
        apiPath="new-arrivals"
        viewAllLink="/search?sort=newest"
      />

      {/* Custom Craft Request CTA Banner */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-stone-900 via-[#2C1D18] to-stone-900 rounded-3xl p-8 md:p-10 text-white relative overflow-hidden shadow-lg border border-stone-800">
          <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/2 w-80 h-80 bg-[#C04A28]/20 rounded-full blur-3xl" />
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left max-w-2xl">
              <span className="inline-block bg-white/10 text-amber-200 font-mono text-[10px] uppercase font-bold tracking-widest px-3 py-1 rounded-full border border-white/10">
                Bespoke & Custom Orders
              </span>
              <h3 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
                Can&apos;t find what you are looking for?
              </h3>
              <p className="text-xs md:text-sm text-stone-300 leading-relaxed">
                Post a custom request with your photos, desired dimensions, or personalized requirements. Verified artisans will review your request and submit custom bids directly to you.
              </p>
            </div>
            <Link href="/custom-requests/new" className="shrink-0">
              <Button className="bg-[#C04A28] hover:bg-[#A83E1E] text-white font-bold px-8 py-3.5 rounded-full text-sm shadow-lg transition-all active:scale-95 border-0">
                Post a Custom Request →
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Trending Now Product Section with Pagination */}
      <ProductGridSection
        title="Trending Now"
        subtitle="Popular handcrafts loved by gifters nationwide."
        initialProducts={trendingNow}
        initialTotal={trendingTotal}
        limit={20}
        apiPath="trending"
        viewAllLink="/search?sort=trending"
      />

      {/* Corporate Gifts Entry */}
      <section className="max-w-md mx-auto px-4 pt-2">
        <div className="bg-white border border-[#EFE6DC] rounded-2xl p-6 text-center space-y-3 shadow-2xs">
          <h4 className="font-bold text-[#332A24] text-sm">Planning corporate or bulk orders?</h4>
          <p className="text-xs text-stone-500 leading-relaxed">
            Customize corporate sets with logo branding, bulk pricing, and specialized custom boxes.
          </p>
          <Link href="/corporate" className="inline-block text-xs font-bold text-[#C04A28] hover:underline">
            Explore Corporate Gifts →
          </Link>
        </div>
      </section>

      {/* Full-Bleed Integrated Feature Highlights Banner - Placed just above Footer */}
      <section className="w-full bg-[#FFF9F3] border-y border-[#F3E7DA] py-8 mt-12">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            <div className="flex items-center gap-3 px-2 py-1">
              <div className="w-10 h-10 rounded-full bg-[#FCECE0] text-[#C04A28] flex items-center justify-center shrink-0">
                <Star className="w-5 h-5 fill-[#C04A28]/20" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-[#332A24]">New Arrivals</h4>
                <p className="text-[11px] text-stone-500">Handpicked just for you</p>
              </div>
            </div>

            <div className="flex items-center gap-3 px-2 py-1 border-t md:border-t-0 md:border-l border-[#F0E4D6] pt-3 md:pt-0">
              <div className="w-10 h-10 rounded-full bg-[#FCECE0] text-[#C04A28] flex items-center justify-center shrink-0">
                <Gift className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-[#332A24]">Gifts for Every Occasion</h4>
                <p className="text-[11px] text-stone-500">Birthdays, Anniversaries & more</p>
              </div>
            </div>

            <div className="flex items-center gap-3 px-2 py-1 border-t md:border-t-0 md:border-l border-[#F0E4D6] pt-3 md:pt-0">
              <div className="w-10 h-10 rounded-full bg-[#FCECE0] text-[#C04A28] flex items-center justify-center shrink-0">
                <Edit3 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-[#332A24]">Custom & Personalised</h4>
                <p className="text-[11px] text-stone-500">Make it truly unique</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

