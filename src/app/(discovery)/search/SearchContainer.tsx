"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { 
  Package, 
  Search as SearchIcon, 
  SlidersHorizontal, 
  ArrowUpDown,
  Store,
  Check,
  ChevronDown,
  X,
  MapPin,
  Sparkles
} from "lucide-react";
import Link from "next/link";
import { Product } from "@/domain/products/entities/product";
import { WishlistHeart } from "@/presentation/components/product/WishlistHeart";
import { ProductCard } from "@/presentation/components/product/ProductCard";
import { PRODUCT_CATEGORIES } from "@/domain/shared/constants";

interface SellerCard {
  id: string;
  store_name: string;
  store_slug: string;
  avatar_url?: string;
  city?: string;
  state?: string;
  rating?: number;
  review_count?: number;
  is_verified?: boolean;
}

interface SearchContainerProps {
  initialProducts: Product[];
  initialTotal: number;
  initialSellerRibbon?: SellerCard[];
  initialFilters: any;
  initialQuery?: string;
}

export function SearchContainer({
  initialProducts,
  initialTotal,
  initialSellerRibbon = [],
  initialFilters,
  initialQuery = "",
}: SearchContainerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Search and Suggestions state
  const [query, setQuery] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState<{ products: string[]; stores: string[] }>({ products: [], stores: [] });
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  
  // Results and Filters state
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [total, setTotal] = useState(initialTotal);
  const [sellerRibbon, setSellerRibbon] = useState<SellerCard[]>(initialSellerRibbon);
  const [loadingResults, setLoadingResults] = useState(false);

  // Filter values
  const [category, setCategory] = useState(initialFilters.category || "");
  const [minPrice, setMinPrice] = useState(initialFilters.minPrice || "");
  const [maxPrice, setMaxPrice] = useState(initialFilters.maxPrice || "");
  const [productType, setProductType] = useState(initialFilters.productType || "");
  const [sellerType, setSellerType] = useState(initialFilters.sellerType || "any");
  const [city, setCity] = useState(initialFilters.city || "");
  const [sortBy, setSortBy] = useState(initialFilters.sortBy || "relevance");
  const [page, setPage] = useState(1);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);

  // Debounced input states to prevent instant re-fetch on every keystroke
  const [debouncedMinPrice, setDebouncedMinPrice] = useState(minPrice);
  const [debouncedMaxPrice, setDebouncedMaxPrice] = useState(maxPrice);
  const [debouncedCity, setDebouncedCity] = useState(city);

  const autocompleteRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const isFirstRender = useRef(true);

  // Debounce minPrice, maxPrice, city
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedMinPrice(minPrice), 400);
    return () => clearTimeout(timer);
  }, [minPrice]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedMaxPrice(maxPrice), 400);
    return () => clearTimeout(timer);
  }, [maxPrice]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedCity(city), 400);
    return () => clearTimeout(timer);
  }, [city]);

  // Click outside listener for suggestions dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (autocompleteRef.current && !autocompleteRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch suggestions when query changes
  useEffect(() => {
    if (query.trim().length < 2) {
      setSuggestions({ products: [], stores: [] });
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(async () => {
      setLoadingSuggestions(true);
      try {
        const res = await fetch(`/api/search/suggestions?q=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          setSuggestions(data);
        }
      } catch (err) {
        console.error("Suggestions fetch error:", err);
      } finally {
        setLoadingSuggestions(false);
      }
    }, 300);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  // Perform actual search when filter/query changes
  const fetchSearchResults = async (
    searchQuery = query,
    filters = { category, minPrice: debouncedMinPrice, maxPrice: debouncedMaxPrice, productType, sellerType, city: debouncedCity, sortBy },
    targetPage = page
  ) => {
    setLoadingResults(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.set("q", searchQuery);
      if (filters.category) params.set("category", filters.category);
      if (filters.minPrice) params.set("min_price", filters.minPrice);
      if (filters.maxPrice) params.set("max_price", filters.maxPrice);
      if (filters.productType) params.set("product_type", filters.productType);
      if (filters.sellerType !== "any") params.set("seller_type", filters.sellerType);
      if (filters.city) params.set("city", filters.city);
      if (filters.sortBy) params.set("sort", filters.sortBy);
      params.set("page", targetPage.toString());

      // Sync URL without full reload
      router.push(`/search?${params.toString()}`, { scroll: false });

      const res = await fetch(`/api/search?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setProducts(data.data || []);
        setTotal(data.meta?.total_count || 0);
        setSellerRibbon(data.seller_ribbon || []);
      }
    } catch (err) {
      console.error("Search fetch error:", err);
    } finally {
      setLoadingResults(false);
    }
  };

  // Trigger search on filter changes (skipping initial mount)
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    fetchSearchResults();
  }, [category, debouncedMinPrice, debouncedMaxPrice, productType, sellerType, debouncedCity, sortBy, page]);

  const handleCategoryChange = (newCat: string) => {
    setPage(1);
    setCategory(newCat);
  };

  const handleProductTypeChange = (newType: string) => {
    setPage(1);
    setProductType(newType);
  };

  const handleSellerTypeChange = (newSellerType: string) => {
    setPage(1);
    setSellerType(newSellerType);
  };

  const handleSortChange = (newSort: string) => {
    setPage(1);
    setSortBy(newSort);
  };

  const handleSuggestionClick = (value: string) => {
    setPage(1);
    setQuery(value);
    setShowSuggestions(false);
    fetchSearchResults(value);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setShowSuggestions(false);
    fetchSearchResults();
  };

  const handleClearFilters = () => {
    setQuery("");
    setCategory("");
    setMinPrice("");
    setMaxPrice("");
    setDebouncedMinPrice("");
    setDebouncedMaxPrice("");
    setProductType("");
    setSellerType("any");
    setCity("");
    setDebouncedCity("");
    setSortBy("relevance");
    setPage(1);
  };

  const renderFilterContent = () => (
    <div className="space-y-6">
      {/* Categories */}
      <div>
        <h4 className="font-bold text-sm text-gray-900 mb-3">Categories</h4>
        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
          {PRODUCT_CATEGORIES.map((cat) => {
            const isActive = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(isActive ? "" : cat)}
                className={`flex items-center justify-between w-full text-left py-2 px-3 rounded-xl text-xs font-semibold transition-all ${
                  isActive 
                    ? "bg-primary/5 text-primary border border-primary/20" 
                    : "text-gray-600 hover:bg-gray-50 border border-transparent"
                }`}
              >
                <span className="truncate">{cat}</span>
                {isActive && <Check className="w-3 h-3 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <h4 className="font-bold text-sm text-gray-900 mb-3">Price Range (₹)</h4>
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => {
              setPage(1);
              setMinPrice(e.target.value);
            }}
            className="w-full text-xs border border-gray-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-medium text-gray-900 bg-white"
          />
          <span className="text-gray-300">-</span>
          <input
            type="number"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => {
              setPage(1);
              setMaxPrice(e.target.value);
            }}
            className="w-full text-xs border border-gray-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-medium text-gray-900 bg-white"
          />
        </div>
      </div>

      {/* Product Type */}
      <div>
        <h4 className="font-bold text-sm text-gray-900 mb-3">Product Type</h4>
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: "Direct", value: "direct" },
            { label: "Custom", value: "custom" },
          ].map((pt) => {
            const isActive = productType === pt.value;
            return (
              <button
                key={pt.value}
                type="button"
                onClick={() => handleProductTypeChange(isActive ? "" : pt.value)}
                className={`py-2 px-3 text-xs font-bold border rounded-xl transition-all ${
                  isActive 
                    ? "bg-primary text-white border-primary" 
                    : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                }`}
              >
                {pt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Seller Type */}
      <div>
        <h4 className="font-bold text-sm text-gray-900 mb-3">Seller Type</h4>
        <div className="space-y-2">
          {[
            { label: "All Sellers", value: "any" },
            { label: "Verified Only", value: "verified" },
            { label: "Bulk Order Ready", value: "bulk_ready" },
          ].map((st) => {
            const isActive = sellerType === st.value;
            return (
              <button
                key={st.value}
                type="button"
                onClick={() => handleSellerTypeChange(st.value)}
                className={`flex items-center justify-between w-full text-left py-2 px-3 rounded-xl text-xs font-semibold transition-all ${
                  isActive 
                    ? "bg-primary/5 text-primary border border-primary/20" 
                    : "text-gray-600 hover:bg-gray-50 border border-transparent"
                }`}
              >
                <span>{st.label}</span>
                {isActive && <Check className="w-3.5 h-3.5 text-primary" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* City / Location */}
      <div>
        <h4 className="font-bold text-sm text-gray-900 mb-3">Artisan Location</h4>
        <div className="relative flex items-center">
          <MapPin className="w-3.5 h-3.5 absolute left-3 text-gray-400" />
          <input
            type="text"
            placeholder="Enter city..."
            value={city}
            onChange={(e) => {
              setPage(1);
              setCity(e.target.value);
            }}
            className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-medium text-gray-900 bg-white"
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Search Bar & Auto-suggestions */}
      <div className="relative max-w-2xl mx-auto mb-12" ref={autocompleteRef}>
        <form onSubmit={handleSearchSubmit} className="relative flex items-center">
          <div className="absolute left-4 text-gray-400">
            <SearchIcon className="w-5 h-5" />
          </div>
          <input
            type="text"
            placeholder="Search unique handmade treasures..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            className="w-full pl-12 pr-10 py-3.5 bg-white border border-gray-200 focus:border-primary rounded-2xl shadow-sm outline-none font-medium transition-all text-sm focus:ring-4 focus:ring-primary/10"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                fetchSearchResults("");
              }}
              className="absolute right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </form>

        {/* Autocomplete Dropdown */}
        {showSuggestions && (suggestions.products.length > 0 || suggestions.stores.length > 0) && (
          <div className="absolute left-0 right-0 top-full mt-2 bg-white border border-gray-100 rounded-2xl shadow-xl z-50 overflow-hidden py-3 animate-in fade-in slide-in-from-top-1 duration-200">
            {suggestions.products.length > 0 && (
              <div className="mb-3">
                <span className="text-[10px] font-bold text-gray-400 px-4 uppercase tracking-wider block mb-1">
                  Matching Treasures
                </span>
                {suggestions.products.map((p) => (
                  <button
                    key={p}
                    onClick={() => handleSuggestionClick(p)}
                    className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center text-sm font-semibold text-gray-700 transition-colors"
                  >
                    <SearchIcon className="w-3.5 h-3.5 text-gray-400 mr-2.5" />
                    {p}
                  </button>
                ))}
              </div>
            )}
            
            {suggestions.stores.length > 0 && (
              <div>
                <span className="text-[10px] font-bold text-gray-400 px-4 uppercase tracking-wider block mb-1">
                  Matching Shops
                </span>
                {suggestions.stores.map((s) => (
                  <button
                    key={s}
                    onClick={() => handleSuggestionClick(s)}
                    className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center text-sm font-semibold text-gray-700 transition-colors"
                  >
                    <Store className="w-3.5 h-3.5 text-gray-400 mr-2.5" />
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Seller Ribbon (Page 1 matching store suggestions) */}
      {sellerRibbon && sellerRibbon.length > 0 && (
        <div className="mb-12 bg-gray-50/50 border border-gray-100 rounded-3xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Store className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold text-gray-900 font-outfit">Artisans matching your search</h2>
          </div>
          <div className="flex flex-wrap gap-4">
            {sellerRibbon.map((seller) => (
              <Link
                key={seller.id}
                href={`/shop/${seller.store_slug}`}
                className="flex items-center bg-white border border-gray-100 rounded-2xl p-4 shadow-sm hover:shadow-md hover:border-gray-200 transition-all flex-1 min-w-[240px] group"
              >
                <div className="w-12 h-12 rounded-xl bg-gray-100 mr-4 overflow-hidden border border-gray-100 relative shrink-0">
                  {seller.avatar_url ? (
                    <img src={seller.avatar_url} alt={seller.store_name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400 font-bold">
                      {seller.store_name.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="flex-grow">
                  <h3 className="font-bold text-gray-900 group-hover:text-primary transition-colors text-sm line-clamp-1">
                    {seller.store_name}
                  </h3>
                  <div className="flex items-center gap-1 mt-1 text-xs text-gray-500">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="line-clamp-1">{seller.city}, {seller.state}</span>
                  </div>
                  {seller.is_verified && (
                    <span className="inline-flex items-center text-[9px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-md mt-1.5 uppercase tracking-wider">
                      Verified Seller
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Main Results Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-10">
        {/* Sidebar Filters - Desktop Only */}
        <aside className="hidden lg:block space-y-8 bg-white border border-gray-100 rounded-2xl p-6 h-fit shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-50 pb-4">
            <h3 className="font-bold text-gray-900 flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-gray-500" />
              Filters
            </h3>
            <button 
              onClick={handleClearFilters}
              className="text-xs text-gray-400 hover:text-primary font-bold transition-colors"
            >
              Clear All
            </button>
          </div>
          {renderFilterContent()}
        </aside>

        {/* Results display and Sorting */}
        <div className="lg:col-span-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div className="flex justify-between items-center w-full sm:w-auto">
              <p className="text-gray-500 font-medium text-sm">
                {loadingResults ? "Finding treasures..." : `${total} matching products found`}
              </p>
              {/* Mobile filter button */}
              <button
                onClick={() => setIsMobileFiltersOpen(true)}
                className="lg:hidden flex items-center gap-2 px-3 py-1.5 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 bg-white"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filters
              </button>
            </div>
            
            {/* Sorting controls */}
            <div className="flex items-center gap-2 self-end sm:self-auto">
              <ArrowUpDown className="w-4 h-4 text-gray-400" />
              <select
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value)}
                className="text-xs font-bold text-gray-700 bg-white border border-gray-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer transition-all"
              >
                <option value="relevance">Relevance</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="newest">New arrivals</option>
              </select>
            </div>
          </div>

          {/* Mobile Filters Drawer */}
          {isMobileFiltersOpen && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <div 
                className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300"
                onClick={() => setIsMobileFiltersOpen(false)}
              />
              <div className="relative flex flex-col w-full mt-auto h-[80vh] bg-white rounded-t-3xl shadow-2xl p-6 overflow-y-auto animate-in slide-in-from-bottom duration-300">
                <div className="flex items-center justify-between border-b pb-4 mb-4">
                  <h3 className="font-bold text-gray-900 flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-gray-500" />
                    Filters
                  </h3>
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={() => { handleClearFilters(); setIsMobileFiltersOpen(false); }}
                      className="text-xs text-gray-400 hover:text-primary font-bold"
                    >
                      Clear All
                    </button>
                    <button onClick={() => setIsMobileFiltersOpen(false)} className="p-1 text-gray-500 hover:text-gray-900">
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                </div>
                {renderFilterContent()}
              </div>
            </div>
          )}


          {/* Grid Products */}
          {loadingResults ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 opacity-60">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="animate-pulse flex flex-col space-y-4">
                  <div className="aspect-[4/5] bg-gray-200 rounded-2xl w-full" />
                  <div className="h-4 bg-gray-200 rounded-md w-2/3" />
                  <div className="h-4 bg-gray-200 rounded-md w-1/3" />
                </div>
              ))}
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-gray-50 rounded-3xl border border-dashed p-8">
              <SearchIcon className="h-10 w-10 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-900">No matching treasures found</h3>
              <p className="text-gray-500 text-xs mt-2 max-w-sm mx-auto mb-6">
                Try relaxing your filter parameters or checking popular categories.
              </p>
              <div className="flex flex-wrap gap-2 justify-center max-w-md mx-auto">
                {PRODUCT_CATEGORIES.slice(0, 8).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => {
                      setCategory(cat);
                    }}
                    className="px-4 py-2 border border-gray-200 rounded-xl bg-white text-xs font-bold text-gray-600 hover:bg-gray-50 transition-all active:scale-95"
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
