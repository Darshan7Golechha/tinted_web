"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Package,
  SlidersHorizontal,
  ArrowRight,
  Sparkles,
  Gift,
  Building,
  CheckCircle2,
  Phone,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  BadgePercent,
  Loader2,
  X,
  Search
} from "lucide-react";
import { GiftLoader } from "@/presentation/components/common/gift-loader";
import { WishlistHeart } from "@/presentation/components/product/WishlistHeart";
import { ProductCard } from "@/presentation/components/product/ProductCard";
import { Button } from "@/presentation/components/ui/button";

interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  discounted_price?: number | null;
  thumbnail_url?: string | null;
  category: string;
  is_corporate?: boolean;
  corporate_category?: string | null;
  accepts_branding: boolean;
  moq: number;
}

interface Meta {
  page: number;
  limit: number;
  total_count: number;
  total_pages: number;
}

interface Props {
  initialProducts: Product[];
  initialMeta: Meta;
  initialFilters: {
    corporate_category?: string;
    accepts_branding?: boolean;
    is_bulk_ready?: boolean;
    min_price?: number;
    max_price?: number;
    occasion?: string;
  };
}

const CORPORATE_CATEGORIES = [
  "Employee Welcome Kits",
  "Eco Friendly Gifts",
  "Client Gifts",
  "Employee Gifts",
  "Drinkware",
  "Promotional Products"
];

const CATEGORY_IMAGES: Record<string, string> = {
  "Employee Welcome Kits": "https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&q=80&w=200",
  "Eco Friendly Gifts": "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=200",
  "Client Gifts": "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&q=80&w=200",
  "Employee Gifts": "https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&q=80&w=200",
  "Drinkware": "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&q=80&w=200",
  "Promotional Products": "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&q=80&w=200"
};

const OCCASION_TAGS = [
  "Diwali",
  "Christmas",
  "New Year",
  "Anniversary",
  "Everyday"
];

export default function CorporatePageClient({
  initialProducts,
  initialMeta,
  initialFilters,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // State initialized from initial values or searchParams
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [meta, setMeta] = useState<Meta>(initialMeta);
  const [loading, setLoading] = useState(false);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [isInitialMount, setIsInitialMount] = useState(true);

  // Search state specifically for corporate
  const [searchQuery, setSearchQuery] = useState<string>(searchParams.get("q") || "");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  // Filters state
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    searchParams.get("category") ? [searchParams.get("category")!] : []
  );
  const [minPrice, setMinPrice] = useState<string>(searchParams.get("min_price") || "");
  const [maxPrice, setMaxPrice] = useState<string>(searchParams.get("max_price") || "");
  const [acceptsBranding, setAcceptsBranding] = useState<boolean>(
    searchParams.get("accepts_branding") === "true"
  );
  const [isBulkReady, setIsBulkReady] = useState<boolean>(
    searchParams.get("is_bulk_ready") === "true"
  );
  const [selectedOccasions, setSelectedOccasions] = useState<string[]>(
    searchParams.get("occasion") ? [searchParams.get("occasion")!] : []
  );
  const [page, setPage] = useState<number>(
    searchParams.get("page") ? parseInt(searchParams.get("page")!) : 1
  );

  // Sync corporate autocomplete suggestions
  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search/suggestions?q=${encodeURIComponent(searchQuery)}&is_corporate=true`);
        if (res.ok) {
          const data = await res.json();
          setSuggestions(data.products || []);
        }
      } catch {
        // ignore
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Click outside to hide suggestions
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Sync URL search params
  const updateUrlAndFetch = async (updatedPage?: number) => {
    setLoading(true);
    const params = new URLSearchParams();
    
    const targetPage = updatedPage ?? page;
    params.set("page", targetPage.toString());
    params.set("limit", "20");

    if (searchQuery.trim()) {
      params.set("q", searchQuery.trim());
    }
    if (selectedCategories.length > 0) {
      params.set("corporate_category", selectedCategories[0]);
    }
    if (minPrice) params.set("min_price", minPrice);
    if (maxPrice) params.set("max_price", maxPrice);
    if (acceptsBranding) params.set("accepts_branding", "true");
    if (isBulkReady) params.set("is_bulk_ready", "true");
    if (selectedOccasions.length > 0) {
      params.set("occasion", selectedOccasions[0]);
    }

    const newQuery = params.toString();
    router.replace(`/corporate?${newQuery}`, { scroll: false });

    try {
      const res = await fetch(`/api/corporate/browse?${newQuery}`);
      if (res.ok) {
        const json = await res.json();
        setProducts(json.data || []);
        setMeta(json.meta || { page: 1, limit: 20, total_count: 0, total_pages: 1 });
      }
    } catch (err) {
      console.error("Failed to fetch corporate items", err);
    } finally {
      setLoading(false);
    }
  };

  // Trigger fetch when filter options change (skip initial mount to preserve server state)
  useEffect(() => {
    if (isInitialMount) {
      setIsInitialMount(false);
      return;
    }
    updateUrlAndFetch(1);
    setPage(1);
  }, [selectedCategories, minPrice, maxPrice, acceptsBranding, isBulkReady, selectedOccasions]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    updateUrlAndFetch(1);
    setPage(1);
  };

  const handleSuggestionClick = (title: string) => {
    setSearchQuery(title);
    setShowSuggestions(false);
    updateUrlAndFetch(1);
    setPage(1);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    updateUrlAndFetch(newPage);
    const el = document.getElementById("catalog-section");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const handleCategoryCircleClick = (cat: string) => {
    if (selectedCategories.includes(cat)) {
      setSelectedCategories([]);
    } else {
      setSelectedCategories([cat]);
    }
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedCategories([]);
    setMinPrice("");
    setMaxPrice("");
    setAcceptsBranding(false);
    setIsBulkReady(false);
    setSelectedOccasions([]);
    setPage(1);
  };

  const renderFilterContent = () => (
    <div className="space-y-6">
      {/* Categories Checklist */}
      <div>
        <h4 className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-3">Corporate Category</h4>
        <div className="space-y-2.5">
          {CORPORATE_CATEGORIES.map((cat) => (
            <label key={cat} className="flex items-center gap-2.5 text-xs font-semibold text-[#332A24] cursor-pointer">
              <input
                type="checkbox"
                checked={selectedCategories.includes(cat)}
                onChange={() => {
                  setSelectedCategories((prev) =>
                    prev.includes(cat) ? prev.filter((c) => c !== cat) : [cat]
                  );
                }}
                className="rounded border-[#EFE6DC] text-[#C04A28] focus:ring-[#C04A28]"
              />
              <span>{cat}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Unit Price */}
      <div>
        <h4 className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-3">Budget Per Unit</h4>
        <div className="flex gap-2 items-center">
          <input
            type="number"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="w-full border border-[#EFE6DC] bg-white rounded-lg px-2.5 py-1.5 text-xs text-[#332A24] focus:outline-none focus:ring-1 focus:ring-[#C04A28]"
          />
          <span className="text-stone-400 text-xs">-</span>
          <input
            type="number"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="w-full border border-[#EFE6DC] bg-white rounded-lg px-2.5 py-1.5 text-xs text-[#332A24] focus:outline-none focus:ring-1 focus:ring-[#C04A28]"
          />
        </div>
      </div>

      {/* Custom Toggles */}
      <div>
        <h4 className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-3">Customizations</h4>
        <div className="space-y-3">
          <label className="flex items-center gap-2.5 text-xs font-semibold text-[#332A24] cursor-pointer">
            <input
              type="checkbox"
              checked={acceptsBranding}
              onChange={(e) => setAcceptsBranding(e.target.checked)}
              className="rounded border-[#EFE6DC] text-[#C04A28] focus:ring-[#C04A28]"
            />
            <span>Supports Logo & Branding</span>
          </label>
          <label className="flex items-center gap-2.5 text-xs font-semibold text-[#332A24] cursor-pointer">
            <input
              type="checkbox"
              checked={isBulkReady}
              onChange={(e) => setIsBulkReady(e.target.checked)}
              className="rounded border-[#EFE6DC] text-[#C04A28] focus:ring-[#C04A28]"
            />
            <span>Seller is Bulk Fulfill Ready</span>
          </label>
        </div>
      </div>

      {/* Occasions */}
      <div>
        <h4 className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-3">Occasions</h4>
        <div className="flex flex-wrap gap-1.5">
          {OCCASION_TAGS.map((occ) => {
            const active = selectedOccasions.includes(occ);
            return (
              <button
                key={occ}
                type="button"
                onClick={() => setSelectedOccasions(active ? [] : [occ])}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all border
                ${active ? "bg-[#C04A28] border-[#C04A28] text-white" : "bg-white border-[#EFE6DC] text-stone-600 hover:border-[#C04A28]"}`}
              >
                {occ}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#332A24] space-y-12">
      {/* Edge-to-Edge Full-Bleed Corporate Hero Section */}
      <section className="w-full bg-[#1C1714] text-stone-100 py-16 sm:py-20 relative overflow-hidden -mt-6 border-b border-stone-800">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10 flex flex-col lg:flex-row items-center justify-between gap-10">
          
          <div className="space-y-6 max-w-2xl text-center lg:text-left">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-800/80 border border-stone-700 text-xs font-bold text-[#F4A261] uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5 text-[#F4A261]" /> Corporate Gifting Hub
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold font-display tracking-tight text-white leading-tight">
              Premium Handcrafted <br className="hidden sm:inline" />
              Corporate Gifts
            </h1>
            <p className="text-stone-300 text-sm sm:text-base leading-relaxed max-w-xl">
              Curated from verified Indian artisans. Custom logo branding, bespoke packaging, and reliable pan-India bulk delivery.
            </p>
            <div className="flex flex-wrap gap-4 justify-center lg:justify-start pt-2">
              <Link
                href="/custom-requests/new?request_type=Corporate%20Gifts"
                className="px-7 py-3.5 rounded-full bg-[#C04A28] hover:bg-[#A83E1E] text-white font-bold text-sm transition-all shadow-md active:scale-95"
              >
                Request Custom Order →
              </Link>
            </div>
          </div>

          {/* Quick Info Grid */}
          <div className="w-full lg:w-1/3 grid grid-cols-2 gap-4">
            <div className="bg-stone-900/80 border border-stone-800 p-5 rounded-2xl text-center shadow-2xs">
              <h3 className="font-bold text-[#F4A261] text-base">Bulk Ready</h3>
              <p className="text-[11px] text-stone-400 mt-1">Artisan production slots</p>
            </div>
            <div className="bg-stone-900/80 border border-stone-800 p-5 rounded-2xl text-center shadow-2xs">
              <h3 className="font-bold text-[#F4A261] text-base">GST Invoices</h3>
              <p className="text-[11px] text-stone-400 mt-1">Tax compliant billing</p>
            </div>
            <div className="bg-stone-900/80 border border-stone-800 p-5 rounded-2xl text-center shadow-2xs">
              <h3 className="font-bold text-[#F4A261] text-base">Pan-India</h3>
              <p className="text-[11px] text-stone-400 mt-1">Multi-location delivery</p>
            </div>
            <div className="bg-stone-900/80 border border-stone-800 p-5 rounded-2xl text-center shadow-2xs">
              <h3 className="font-bold text-[#F4A261] text-base">Verified Artisans</h3>
              <p className="text-[11px] text-stone-400 mt-1">Authentic handicrafts</p>
            </div>
          </div>

        </div>
      </section>

      {/* Integrated Edge-to-Edge Category Circles Section */}
      <section className="w-full py-6 border-b border-[#EFE6DC]/60">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-xl md:text-2xl font-bold font-display text-[#332A24] text-center mb-8">
            Shop by Corporate Category
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6 justify-center">
            {CORPORATE_CATEGORIES.map((cat) => {
              const isActive = selectedCategories.includes(cat);
              return (
                <button
                  key={cat}
                  onClick={() => handleCategoryCircleClick(cat)}
                  className="group flex flex-col items-center text-center space-y-3 focus:outline-none"
                >
                  <div
                    className={`w-24 h-24 sm:w-26 sm:h-26 rounded-full overflow-hidden border-2 relative transition-all duration-300 group-hover:scale-105 shadow-2xs
                    ${isActive ? "border-[#C04A28] ring-4 ring-[#C04A28]/20" : "border-[#EFE6DC]"}`}
                  >
                    <img
                      src={CATEGORY_IMAGES[cat] || "https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&q=80&w=200"}
                      alt={cat}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span
                    className={`text-xs font-bold transition-colors max-w-[120px] leading-tight
                    ${isActive ? "text-[#C04A28] font-extrabold" : "text-stone-700 group-hover:text-[#C04A28]"}`}
                  >
                    {cat}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Browse & Segregated Corporate Search Section */}
      <section id="catalog-section" className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-4 scroll-mt-20">
        
        {/* Dedicated Corporate Search Bar */}
        <div className="mb-8 max-w-3xl mx-auto relative" ref={searchRef}>
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <div className="absolute left-4 text-stone-400 pointer-events-none">
              <Search className="w-5 h-5 text-[#C04A28]" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              placeholder="Search corporate gifts, employee welcome kits, bulk items..."
              className="w-full pl-12 pr-28 py-3.5 rounded-2xl bg-white border border-[#EFE6DC] text-sm text-[#332A24] placeholder-stone-400 focus:outline-none focus:border-[#C04A28] focus:ring-2 focus:ring-[#C04A28]/15 shadow-2xs transition-all"
            />
            <button
              type="submit"
              className="absolute right-2 px-5 py-2 bg-[#C04A28] hover:bg-[#A83E1E] text-white text-xs font-bold rounded-xl transition-colors shadow-2xs"
            >
              Search Corporate
            </button>
          </form>

          {/* Autocomplete Suggestions */}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-[#EFE6DC] rounded-2xl shadow-xl z-50 overflow-hidden">
              <div className="p-2 space-y-1">
                {suggestions.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSuggestionClick(item)}
                    className="w-full text-left px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-[#FAF6F0] hover:text-[#C04A28] rounded-xl flex items-center gap-2 transition-colors"
                  >
                    <Search className="w-3.5 h-3.5 text-stone-400" />
                    <span>{item}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Sidebar Filters - Desktop Only */}
          <aside className="hidden lg:block space-y-6">
            <div className="bg-white border border-[#EFE6DC] rounded-2xl p-6 shadow-2xs space-y-6 sticky top-24">
              <div className="flex items-center justify-between pb-4 border-b border-[#F0E6DA]">
                <h3 className="font-bold flex items-center gap-2 text-sm text-[#332A24]">
                  <SlidersHorizontal className="w-4 h-4 text-stone-500" /> Filters
                </h3>
                <button
                  onClick={handleClearFilters}
                  className="text-xs text-[#C04A28] hover:underline font-bold transition-colors"
                >
                  Clear All
                </button>
              </div>
              {renderFilterContent()}
            </div>
          </aside>

          {/* Catalog Grid */}
          <main className="lg:col-span-3 space-y-8">
            {/* Mobile Filters Trigger */}
            <div className="flex lg:hidden justify-between items-center bg-white border border-[#EFE6DC] p-4 rounded-2xl shadow-2xs mb-6">
              <span className="text-xs font-bold text-[#332A24]">
                {meta.total_count} corporate items found
              </span>
              <button
                onClick={() => setIsMobileFiltersOpen(true)}
                className="flex items-center gap-2 px-3 py-1.5 border border-[#EFE6DC] rounded-xl text-xs font-bold text-[#332A24] bg-white"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filters
              </button>
            </div>

            {/* Mobile Filters Drawer */}
            {isMobileFiltersOpen && (
              <div className="fixed inset-0 z-50 flex lg:hidden">
                <div 
                  className="fixed inset-0 bg-black/45 backdrop-blur-sm transition-opacity duration-300"
                  onClick={() => setIsMobileFiltersOpen(false)}
                />
                <div className="relative flex flex-col w-full mt-auto h-[80vh] bg-white rounded-t-3xl shadow-2xl p-6 overflow-y-auto animate-in slide-in-from-bottom duration-300">
                  <div className="flex items-center justify-between border-b border-[#F0E6DA] pb-4 mb-4">
                    <h3 className="font-bold text-[#332A24] flex items-center gap-2">
                      <SlidersHorizontal className="w-4 h-4 text-stone-500" />
                      Filters
                    </h3>
                    <div className="flex items-center gap-4">
                      <button 
                        onClick={() => { handleClearFilters(); setIsMobileFiltersOpen(false); }}
                        className="text-xs text-[#C04A28] hover:underline font-bold"
                      >
                        Clear All
                      </button>
                      <button onClick={() => setIsMobileFiltersOpen(false)} className="p-1 text-stone-500 hover:text-[#332A24]">
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                  {renderFilterContent()}
                </div>
              </div>
            )}

            {loading ? (
              <div className="flex flex-col items-center justify-center py-24 space-y-3">
                <GiftLoader size="lg" text="Updating corporate catalog..." />
              </div>
            ) : products.length > 0 ? (
              <div className="space-y-8 animate-in fade-in duration-200">
                {/* Product Grid using exact ProductCard from Homepage */}
                <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-6 md:gap-8">
                  {products.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      badgeText={`MOQ: ${product.moq}`}
                    />
                  ))}
                </div>

                {/* Pagination */}
                {meta.total_pages > 1 && (
                  <div className="flex justify-center items-center gap-4 pt-8 border-t border-[#F0E6DA]">
                    <button
                      disabled={page <= 1}
                      onClick={() => handlePageChange(page - 1)}
                      className="p-2 border border-[#EFE6DC] rounded-xl bg-white hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="w-4 h-4 text-stone-600" />
                    </button>
                    <span className="text-xs font-bold text-[#332A24]">
                      Page {page} of {meta.total_pages}
                    </span>
                    <button
                      disabled={page >= meta.total_pages}
                      onClick={() => handlePageChange(page + 1)}
                      className="p-2 border border-[#EFE6DC] rounded-xl bg-white hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ChevronRight className="w-4 h-4 text-stone-600" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-20 bg-white border border-dashed border-[#EFE6DC] rounded-3xl p-8 max-w-xl mx-auto space-y-4">
                <div className="w-12 h-12 bg-stone-100 text-stone-500 rounded-full flex items-center justify-center mx-auto">
                  <Package className="w-6 h-6 stroke-[1.5]" />
                </div>
                <h3 className="text-lg font-bold text-[#332A24]">No corporate gifts match query</h3>
                <p className="text-stone-500 text-xs max-w-xs mx-auto leading-relaxed">
                  Try searching for different corporate keywords or reset filters.
                </p>
                <button
                  onClick={handleClearFilters}
                  className="px-6 py-2.5 bg-[#C04A28] hover:bg-[#A83E1E] text-white rounded-full text-xs font-bold transition-all shadow-2xs"
                >
                  Reset Search & Filters
                </button>
              </div>
            )}
          </main>
        </div>
      </section>

      {/* Edge-to-Edge Why Choose Tinted Corporate */}
      <section className="w-full bg-[#1C1714] text-stone-100 py-16 border-t border-stone-800">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-10">
          <div className="max-w-3xl mx-auto space-y-3">
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-white">Why Choose Tinted Corporate?</h2>
            <p className="text-stone-400 text-xs sm:text-sm">We connect corporate buyers directly with traditional Indian artisans for authentic bulk gifting.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6 space-y-3 text-left">
              <CheckCircle2 className="w-7 h-7 text-[#F4A261]" />
              <h3 className="text-base font-bold text-white">Verified Artisans</h3>
              <p className="text-xs text-stone-400 leading-relaxed">
                Direct purchasing supporting certified master craftspersons across India.
              </p>
            </div>
            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6 space-y-3 text-left">
              <CheckCircle2 className="w-7 h-7 text-[#F4A261]" />
              <h3 className="text-base font-bold text-white">GST Invoicing</h3>
              <p className="text-xs text-stone-400 leading-relaxed">
                Automatic GST-compliant tax invoices for corporate tax filing.
              </p>
            </div>
            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6 space-y-3 text-left">
              <CheckCircle2 className="w-7 h-7 text-[#F4A261]" />
              <h3 className="text-base font-bold text-white">Custom Logo Branding</h3>
              <p className="text-xs text-stone-400 leading-relaxed">
                Add business logos, custom premium boxes, cards, or custom tags.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
