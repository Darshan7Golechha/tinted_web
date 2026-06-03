import { searchProductsAction } from "@/app/actions/product-actions";
import { Package, Filter } from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ALLOWED_PRODUCT_CATEGORIES, Product } from "@/domain/products/entities/product";

export async function generateMetadata({ params }: any) {
  const { category } = await params;
  const decodedCategory = decodeURIComponent(category);
  return {
    title: `${decodedCategory} | Tinted`,
    description: `Discover unique handmade ${decodedCategory} from artisans across India.`,
  };
}

export default async function CategoryPage({ params }: any) {
  const { category } = await params;
  const decodedCategory = decodeURIComponent(category);

  // Validate category exists
  if (!ALLOWED_PRODUCT_CATEGORIES.includes(decodedCategory as any)) {
    notFound();
  }

  const result = await searchProductsAction(undefined, {
    category: decodedCategory
  });

  const products = result.products;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 border-b pb-8">
        <div>
          <nav className="flex text-sm text-gray-500 mb-4">
            <Link href="/" className="hover:text-primary">Home</Link>
            <span className="mx-2">/</span>
            <span className="text-gray-900 font-medium">{decodedCategory}</span>
          </nav>
          <h1 className="text-4xl font-display font-bold text-gray-900">{decodedCategory}</h1>
          <p className="text-gray-500 mt-2 max-w-2xl text-lg">
            Explore our curated collection of handcrafted items in {decodedCategory.toLowerCase()}. 
            Each piece is unique and made by skilled artisans.
          </p>
        </div>
        <Button variant="outline" className="flex items-center gap-2">
          <Filter className="h-4 w-4" />
          Filter & Sort
        </Button>
      </div>

      {products.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
          {products.map((product: Product) => (
            <Link key={product.id} href={`/products/${product.id}`} className="group space-y-4">
              <div className="aspect-[4/5] relative rounded-2xl overflow-hidden bg-gray-100 shadow-sm border">
                {product.thumbnail_url ? (
                  <img 
                    src={product.thumbnail_url} 
                    alt={product.title} 
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center">
                    <Package className="h-10 w-10 text-gray-300" />
                  </div>
                )}
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-gray-900 group-hover:text-primary transition-colors line-clamp-2">{product.title}</h3>
                <p className="font-bold text-lg text-gray-900">₹{product.price}</p>
                <p className="text-xs text-green-600 font-medium">Free Delivery</p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-gray-50 rounded-3xl border border-dashed">
          <Package className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-900">No products in this category yet</h3>
          <p className="text-gray-500 mt-2">Check back soon as our artisans are constantly adding new treasures.</p>
          <Link href="/" className="inline-block mt-8">
            <Button>Back to Home</Button>
          </Link>
        </div>
      )}
    </div>
  );
}
