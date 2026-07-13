import Link from "next/link";
import { ArrowRight, ShoppingBag, Sparkles, Heart, Shield, Package } from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/products/supabase-product-repository";
import { WishlistHeart } from "@/presentation/components/product/WishlistHeart";

export default async function HomePage() {
  let products: any[] = [];
  try {
    const supabase = await createServerSupabaseClient();
    const repository = new SupabaseProductRepository(supabase);
    const result = await repository.searchProducts(undefined, { sortBy: "newest" }, 1, 8);
    products = result.products || [];
  } catch (err) {
    console.error("Failed to fetch featured products for homepage:", err);
  }

  const categories = [
    { name: "Home Decor", image: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&q=80&w=400" },
    { name: "Apparel", image: "https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&q=80&w=400" },
    { name: "Jewelry", image: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&q=80&w=400" },
    { name: "Bath & Beauty", image: "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&q=80&w=400" },
  ];

  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="relative h-[600px] flex items-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1459749411177-042180ce673c?auto=format&fit=crop&q=80&w=2000" 
            alt="Artisan at work" 
            className="w-full h-full object-cover brightness-50"
          />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-white">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-sm font-medium">
              <Sparkles className="h-4 w-4 text-yellow-400" />
              <span>Celebrating Indian Craftsmanship</span>
            </div>
            <h1 className="font-display text-6xl md:text-7xl font-bold leading-tight tracking-tighter">
              Authentic. <br />Handmade. <br />Direct from Artisans.
            </h1>
            <p className="text-xl text-white/80 max-w-lg leading-relaxed">
              Discover unique, handcrafted treasures that tell a story. Support local creators from every corner of India.
            </p>
            <div className="flex flex-wrap gap-4 pt-4">
              <Link href="/search">
                <Button size="lg" className="bg-white text-primary hover:bg-gray-100 h-14 px-8 text-lg font-bold">
                  Shop the Collection
                </Button>
              </Link>
              <Link href="/custom-requests/new">
                <Button size="lg" variant="outline" className="text-white border-white hover:bg-white/10 h-14 px-8 text-lg">
                  Request Custom Creation →
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Indicators */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 bg-white p-10 rounded-2xl border shadow-sm">
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="p-3 bg-primary/5 rounded-full">
              <Shield className="h-8 w-8 text-primary" />
            </div>
            <h3 className="font-bold text-lg text-gray-900">Verified Artisans</h3>
            <p className="text-gray-500 text-sm">Every seller is personally vetted for authenticity and craft quality.</p>
          </div>
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="p-3 bg-primary/5 rounded-full">
              <Heart className="h-8 w-8 text-primary" />
            </div>
            <h3 className="font-bold text-lg text-gray-900">Made with Love</h3>
            <p className="text-gray-500 text-sm">Support traditional crafts and sustainable livelihoods across India.</p>
          </div>
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="p-3 bg-primary/5 rounded-full">
              <ShoppingBag className="h-8 w-8 text-primary" />
            </div>
            <h3 className="font-bold text-lg text-gray-900">Secure Payments</h3>
            <p className="text-gray-500 text-sm">Your transactions are safe and we ensure artisans get their fair share.</p>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex items-end justify-between border-b pb-4">
          <div>
            <h2 className="text-3xl font-display font-bold text-gray-900">Shop by Category</h2>
            <p className="text-gray-500 mt-1">Explore curated collections of handmade wonders.</p>
          </div>
          <Link href="/search" className="text-primary font-bold flex items-center gap-1 hover:underline">
            View All <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {categories.map((cat) => (
            <Link 
              key={cat.name} 
              href={`/search?category=${encodeURIComponent(cat.name)}`}
              className="group relative h-64 rounded-xl overflow-hidden shadow-sm"
            >
              <img 
                src={cat.image} 
                alt={cat.name} 
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-6">
                <h3 className="text-white font-bold text-xl">{cat.name}</h3>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Treasures */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 animate-fade-in">
        <div className="flex items-end justify-between border-b pb-4">
          <div>
            <h2 className="text-3xl font-display font-bold text-gray-900">Featured Treasures</h2>
            <p className="text-gray-500 mt-1">Recently added handcrafted pieces from our verified sellers.</p>
          </div>
          <Link href="/search" className="text-primary font-bold flex items-center gap-1 hover:underline">
            Explore All <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
            {products.map((product) => (
              <Link 
                key={product.id} 
                href={`/products/${product.id}`} 
                className="group flex flex-col bg-white border border-gray-100 hover:border-gray-200 rounded-2xl overflow-hidden hover:shadow-lg transition-all duration-300"
              >
                <div className="aspect-[4/5] relative bg-gray-50 overflow-hidden">
                  {product.thumbnail_url ? (
                    <img 
                      src={product.thumbnail_url} 
                      alt={product.title} 
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-gray-300">
                      <Package className="w-10 h-10" />
                    </div>
                  )}
                  {product.discounted_price && (
                    <div className="absolute top-4 left-4 bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                      Sale
                    </div>
                  )}
                  <div className="absolute top-4 right-4 z-10">
                    <WishlistHeart productId={product.id} className="shadow-md" />
                  </div>
                </div>
                
                <div className="p-4 flex flex-col flex-grow">
                  <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-widest">
                    {product.category}
                  </span>
                  <h3 className="font-bold text-gray-900 group-hover:text-primary transition-colors text-sm mt-1 line-clamp-1">
                    {product.title}
                  </h3>
                  
                  <div className="flex items-center gap-2 mt-2">
                    <span className="font-extrabold text-base text-gray-900">₹{product.price}</span>
                    {product.discounted_price && (
                      <span className="text-xs text-gray-400 line-through">₹{product.discounted_price}</span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-gray-50 border border-dashed rounded-2xl">
            <Package className="h-10 w-10 text-gray-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-gray-900">No treasures available yet</h3>
            <p className="text-xs text-gray-500 mt-1">Check back later or become the first artisan to list a product!</p>
          </div>
        )}
      </section>

      {/* Call to Action */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-primary rounded-3xl p-12 text-center space-y-6 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/2 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/2 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
          
          <h2 className="text-4xl font-display font-bold">Are you an artisan?</h2>
          <p className="text-xl text-white/80 max-w-xl mx-auto">
            Join our growing community of creators and start selling your handmade treasures to customers across the country.
          </p>
          <div className="pt-4">
            <Link href="/signup">
              <Button size="lg" className="bg-white text-primary hover:bg-gray-100 font-bold h-14 px-10 text-lg">
                Create Your Shop
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
