"use client";

import { useState, useEffect } from "react";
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
  Loader2
} from "lucide-react";
import { WishlistHeart } from "@/presentation/components/product/WishlistHeart";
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

  // Sync URL search params
  const updateUrlAndFetch = async (updatedPage?: number) => {
    setLoading(true);
    const params = new URLSearchParams();
    
    const targetPage = updatedPage ?? page;
    params.set("page", targetPage.toString());
    params.set("limit", "20");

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

    // Push state to router (URL only, no hard reload)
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

  // Trigger fetch when filter options change
  useEffect(() => {
    updateUrlAndFetch(1);
    setPage(1);
  }, [selectedCategories, minPrice, maxPrice, acceptsBranding, isBulkReady, selectedOccasions]);

  // Page click helper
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
    setSelectedCategories([]);
    setMinPrice("");
    setMaxPrice("");
    setAcceptsBranding(false);
    setIsBulkReady(false);
    setSelectedOccasions([]);
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-midnight py-24 text-warmwhite">
        <div className="absolute inset-0 z-0">
          <img 
            src="/corporate-hero.jpg" 
            alt="Premium Corporate Gifts" 
            className="w-full h-full object-cover brightness-[0.25]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-midnight via-midnight/80 to-transparent opacity-90 z-10" />
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20 text-center lg:text-left flex flex-col lg:flex-row items-center gap-12">
          <div className="flex-1 space-y-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-gold uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5 text-gold" /> Corporate Gifting Partner
            </span>
            <h1 className="text-4xl md:text-6xl font-extrabold font-display tracking-tight text-warmwhite leading-tight">
              Premium Handcrafted Corporate Gifts
            </h1>
            <p className="text-warmwhite/80 text-lg md:text-xl leading-relaxed max-w-2xl">
              Curated by verified Indian artisans. Custom logo placement, bespoke packaging, and reliable pan-India delivery. Bulk orders welcome.
            </p>
            <div className="flex flex-wrap gap-4 justify-center lg:justify-start">
              <Link
                href="/custom-requests/new?request_type=Corporate%20Gifts"
                className="px-6 py-3.5 rounded-xl bg-gold hover:bg-gold/90 text-midnight font-bold transition-all shadow-lg shadow-gold/5"
              >
                Request Custom Order
              </Link>
            </div>
          </div>
          
          <div className="w-full lg:w-1/3 grid grid-cols-2 gap-4">
            <div className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/20 text-center">
              <h3 className="font-bold text-gold text-lg">Bulk Ready</h3>
              <p className="text-xs text-warmwhite/70 mt-1">High capacity artisan production slots</p>
            </div>
            <div className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/20 text-center">
              <h3 className="font-bold text-gold text-lg">GST Invoices</h3>
              <p className="text-xs text-warmwhite/70 mt-1">Fully GST compliant tax breakdowns</p>
            </div>
            <div className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/20 text-center">
              <h3 className="font-bold text-gold text-lg">Pan-India Delivery</h3>
              <p className="text-xs text-warmwhite/70 mt-1">Secure logistics to single/multi addresses</p>
            </div>
            <div className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/20 text-center">
              <h3 className="font-bold text-gold text-lg">Verified Artisans</h3>
              <p className="text-xs text-warmwhite/70 mt-1">100% authentic local handicraft items</p>
            </div>
          </div>
        </div>
      </section>

      {/* Category Circles Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-2xl font-bold font-display text-midnight text-center mb-10">Shop by Corporate Category</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-8 justify-center">
          {CORPORATE_CATEGORIES.map((cat) => {
            const isActive = selectedCategories.includes(cat);
            return (
              <button
                key={cat}
                onClick={() => handleCategoryCircleClick(cat)}
                className="group flex flex-col items-center text-center space-y-3 focus:outline-none"
              >
                <div
                  className={`w-28 h-28 rounded-full overflow-hidden border-2 relative transition-all duration-300 group-hover:scale-105 shadow-sm
                  ${isActive ? "border-gold ring-4 ring-gold/20" : "border-border"}`}
                >
                  <img
                    src={CATEGORY_IMAGES[cat] || "https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&q=80&w=200"}
                    alt={cat}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 transition-colors" />
                </div>
                <span
                  className={`text-xs font-bold transition-colors max-w-[120px] leading-tight
                  ${isActive ? "text-gold font-extrabold" : "text-slategray group-hover:text-gold"}`}
                >
                  {cat}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Browse Section */}
      <section id="catalog-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 scroll-mt-20">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Sidebar Filters */}
          <aside className="space-y-6">
            <div className="bg-card border border-border/60 rounded-2xl p-6 shadow-sm space-y-6 sticky top-24 text-card-foreground">
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <h3 className="font-bold flex items-center gap-2 text-sm text-midnight">
                  <SlidersHorizontal className="w-4 h-4 text-slategray" /> Filters
                </h3>
                <button
                  onClick={handleClearFilters}
                  className="text-xs text-gold hover:text-gold/80 font-bold transition-colors"
                >
                  Clear All
                </button>
              </div>

              {/* Categories Checklist */}
              <div>
                <h4 className="text-xs font-bold text-slategray uppercase tracking-wider mb-3">Corporate Category</h4>
                <div className="space-y-2.5">
                  {CORPORATE_CATEGORIES.map((cat) => (
                    <label key={cat} className="flex items-center gap-2.5 text-xs font-semibold text-midnight cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedCategories.includes(cat)}
                        onChange={() => {
                          setSelectedCategories((prev) =>
                            prev.includes(cat) ? prev.filter((c) => c !== cat) : [cat]
                          );
                        }}
                        className="rounded border-border text-gold focus:ring-gold"
                      />
                      <span>{cat}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Unit Price */}
              <div>
                <h4 className="text-xs font-bold text-slategray uppercase tracking-wider mb-3">Budget Per Unit</h4>
                <div className="flex gap-2 items-center">
                  <input
                    type="number"
                    placeholder="Min"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="w-full border border-border bg-background rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-gold"
                  />
                  <span className="text-slategray text-xs">-</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="w-full border border-border bg-background rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-gold"
                  />
                </div>
              </div>

              {/* Custom Toggles */}
              <div>
                <h4 className="text-xs font-bold text-slategray uppercase tracking-wider mb-3">Customizations</h4>
                <div className="space-y-3">
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-midnight cursor-pointer">
                    <input
                      type="checkbox"
                      checked={acceptsBranding}
                      onChange={(e) => setAcceptsBranding(e.target.checked)}
                      className="rounded border-border text-gold focus:ring-gold"
                    />
                    <span>Supports Logo & Branding</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-midnight cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isBulkReady}
                      onChange={(e) => setIsBulkReady(e.target.checked)}
                      className="rounded border-border text-gold focus:ring-gold"
                    />
                    <span>Seller is Bulk Fulfill Ready</span>
                  </label>
                </div>
              </div>

              {/* Occasions */}
              <div>
                <h4 className="text-xs font-bold text-slategray uppercase tracking-wider mb-3">Occasions</h4>
                <div className="flex flex-wrap gap-1.5">
                  {OCCASION_TAGS.map((occ) => {
                    const active = selectedOccasions.includes(occ);
                    return (
                      <button
                        key={occ}
                        type="button"
                        onClick={() => setSelectedOccasions(active ? [] : [occ])}
                        className={`px-2 py-1 rounded-full text-xxs font-bold transition-all border
                        ${active ? "bg-gold border-gold text-midnight" : "bg-card border-border text-slategray hover:border-gold"}`}
                      >
                        {occ}
                      </button>
                    );
                  })}
                </div>
              </div>

            </div>
          </aside>

          {/* Catalog Grid */}
          <main className="lg:col-span-3 space-y-8">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-32 space-y-3">
                <Loader2 className="w-8 h-8 text-gold animate-spin" />
                <span className="text-slategray text-xs font-semibold">Updating catalog...</span>
              </div>
            ) : products.length > 0 ? (
              <div className="space-y-8 animate-in fade-in duration-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                  {products.map((product) => {
                    const hasDiscount = product.discounted_price != null && product.discounted_price < product.price;
                    return (
                      <div
                        key={product.id}
                        className="group flex flex-col bg-card border border-border/50 hover:border-gold/35 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 relative overflow-hidden text-card-foreground"
                      >
                        {/* Thumbnail */}
                        <Link href={`/products/${product.id}`} className="aspect-[4/5] relative bg-stone-50 overflow-hidden block">
                          {product.thumbnail_url ? (
                            <img
                              src={product.thumbnail_url}
                              alt={product.title}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center text-stone-300">
                              <Package className="w-12 h-12 stroke-[1.5]" />
                            </div>
                          )}
                          <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start">
                            {product.accepts_branding && (
                              <span className="bg-midnight text-warmwhite text-[8px] font-bold px-2 py-0.5 rounded uppercase tracking-wider border border-slategray/30">
                                Branding Available
                              </span>
                            )}
                            <span className="bg-gold text-midnight text-[8px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">
                              Bulk Ready
                            </span>
                          </div>
                        </Link>

                        {/* Details */}
                        <div className="p-4 flex flex-col flex-1">
                          <span className="text-[9px] font-extrabold text-slategray/80 uppercase tracking-widest">
                            {product.corporate_category || product.category}
                          </span>
                          <div className="flex justify-between items-start gap-2 mt-1">
                            <Link href={`/products/${product.id}`} className="font-bold text-midnight group-hover:text-gold transition-colors text-sm line-clamp-1 flex-grow">
                              {product.title}
                            </Link>
                            <WishlistHeart productId={product.id} className="p-1 border-stone-100 flex-shrink-0" />
                          </div>

                          <div className="flex items-center gap-2 mt-2">
                            <span className="font-extrabold text-sm text-midnight">₹{hasDiscount ? product.discounted_price : product.price}</span>
                            {hasDiscount && (
                              <span className="text-xs text-slategray/70 line-through">₹{product.price}</span>
                            )}
                          </div>
                          
                          <p className="text-[10px] text-slategray/80 mt-1">Min. Order Qty: {product.moq}</p>

                          {/* CTA Actions */}
                          <div className="mt-4 pt-3 border-t border-border flex gap-2">
                            <Link
                              href={`/products/${product.id}`}
                              className="flex-1 text-center py-2 bg-midnight hover:bg-midnight/90 text-warmwhite font-bold text-xs rounded-lg transition-colors"
                            >
                              Get Details
                            </Link>
                            <Link
                              href={`/custom-requests/new?request_type=Corporate%2520Gifts&title=Bulk%2520Enquiry%2520for%2520${encodeURIComponent(product.title)}`}
                              className="flex-1 text-center py-2 bg-gold hover:bg-gold/90 text-midnight font-bold text-xs rounded-lg transition-colors"
                            >
                              Get Quote
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Pagination */}
                {meta.total_pages > 1 && (
                  <div className="flex justify-center items-center gap-4 pt-8 border-t border-border">
                    <button
                      disabled={page <= 1}
                      onClick={() => handlePageChange(page - 1)}
                      className="p-2 border border-border rounded-xl bg-card hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="w-4 h-4 text-slategray" />
                    </button>
                    <span className="text-xs font-bold text-midnight">
                      Page {page} of {meta.total_pages}
                    </span>
                    <button
                      disabled={page >= meta.total_pages}
                      onClick={() => handlePageChange(page + 1)}
                      className="p-2 border border-border rounded-xl bg-card hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ChevronRight className="w-4 h-4 text-slategray" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-24 bg-card border border-dashed border-border rounded-3xl p-8 max-w-xl mx-auto space-y-4 text-card-foreground">
                <div className="w-12 h-12 bg-muted text-slategray rounded-full flex items-center justify-center mx-auto">
                  <Package className="w-6 h-6 stroke-[1.5]" />
                </div>
                <h3 className="text-lg font-bold text-midnight">No corporate gifts match filters</h3>
                <p className="text-slategray text-xs max-w-xs mx-auto leading-relaxed">
                  Try adjusting your unit budget range, removing customization checkboxes, or check back later!
                </p>
                <button
                  onClick={handleClearFilters}
                  className="px-5 py-2 bg-gold hover:bg-gold/90 text-midnight rounded-xl text-xs font-bold transition-all"
                >
                  Reset Filters
                </button>
              </div>
            )}
          </main>
        </div>
      </section>

      {/* Why Choose Section */}
      <section className="bg-midnight text-warmwhite py-20 border-t border-slategray/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-12">
          <div className="max-w-3xl mx-auto space-y-4">
            <h2 className="text-3xl font-bold font-display text-warmwhite">Why Choose Tinted Corporate?</h2>
            <p className="text-warmwhite/80 text-sm">We connect you directly with local creators and traditional artisans to deliver premium gifts that leave a lasting impression.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white/10 border border-white/20 rounded-2xl p-8 space-y-4 text-left">
              <CheckCircle2 className="w-8 h-8 text-gold" />
              <h3 className="text-lg font-bold text-warmwhite">Verified Artisans</h3>
              <p className="text-xs text-warmwhite/80 leading-relaxed">
                Every purchase directly supports verified master craftspersons keeping historical traditional skills alive.
              </p>
            </div>
            <div className="bg-white/10 border border-white/20 rounded-2xl p-8 space-y-4 text-left">
              <CheckCircle2 className="w-8 h-8 text-gold" />
              <h3 className="text-lg font-bold text-warmwhite">GST Compliant Invoices</h3>
              <p className="text-xs text-warmwhite/80 leading-relaxed">
                Seamless corporate taxation filing with automatic, downloadable GST tax invoices for accounting records.
              </p>
            </div>
            <div className="bg-white/10 border border-white/20 rounded-2xl p-8 space-y-4 text-left">
              <CheckCircle2 className="w-8 h-8 text-gold" />
              <h3 className="text-lg font-bold text-warmwhite">Custom Branding</h3>
              <p className="text-xs text-warmwhite/80 leading-relaxed">
                Add business logos, custom premium packaging boxes, card insertions, or custom tags directly to order items.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Gifting expert CTA banner */}
      <section className="bg-card border-t border-border py-16 text-card-foreground">
        <div className="max-w-4xl mx-auto px-4 text-center space-y-6">
          <h2 className="text-2xl font-bold font-display text-midnight font-bold">Planning a corporate event or employee gifting program?</h2>
          <p className="text-slategray text-sm leading-relaxed max-w-xl mx-auto">
            Get personalized assistance. Our gifting experts will help you select items, coordinate logo placement, and manage bulk packaging and delivery logistics.
          </p>
          <div className="pt-2">
            <Link
              href="/custom-requests/new?request_type=Corporate%20Gifts"
              className="inline-flex items-center gap-2 px-6 py-3 bg-gold text-midnight rounded-xl font-bold text-sm hover:bg-gold/90 transition-colors shadow-md shadow-gold/5"
            >
              <Phone className="w-4 h-4 text-midnight" /> Talk to Our Gifting Expert
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
