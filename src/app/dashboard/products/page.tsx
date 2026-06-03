import Link from "next/link";
import { Plus, Edit, Eye, Trash2, Package } from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { getProductsBySellerAction, archiveProductAction } from "./actions";

export const metadata = { title: "My Products | Tinted Dashboard" };

export default async function ProductsPage() {
  const result   = await getProductsBySellerAction();
  const products = result.success ? result.products ?? [] : [];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Products</h1>
          <p className="text-gray-500 mt-1">Manage your catalog and stock levels.</p>
        </div>
        <Link href="/dashboard/products/new">
          <Button className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add Product
          </Button>
        </Link>
      </div>

      {products.length > 0 ? (
        <div className="bg-white border rounded-xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-4 font-medium text-gray-600">Product</th>
                <th className="px-6 py-4 font-medium text-gray-600">Category</th>
                <th className="px-6 py-4 font-medium text-gray-600">Price</th>
                <th className="px-6 py-4 font-medium text-gray-600">Status</th>
                <th className="px-6 py-4 font-medium text-gray-600 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {products.map((product) => (
                <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-lg bg-gray-100 flex-shrink-0 overflow-hidden border">
                        {product.thumbnail_url ? (
                          <img
                            src={product.thumbnail_url}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center">
                            <Package className="h-5 w-5 text-gray-400" />
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 line-clamp-1">{product.title}</p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {product.product_type.replace("_", " ")}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-600">{product.category}</td>
                  <td className="px-6 py-4 font-medium text-gray-900">₹{product.price}</td>
                  <td className="px-6 py-4">
                    {product.is_published ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full
                                       text-xs font-medium bg-green-100 text-green-800">
                        Published
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full
                                       text-xs font-medium bg-gray-100 text-gray-600">
                        Draft
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/products/${product.id}`} target="_blank">
                        <Button variant="ghost" size="icon" title="View public page">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Link href={`/dashboard/products/${product.id}/edit`}>
                        <Button variant="ghost" size="icon" title="Edit product">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </Link>
                      {/* Archive — server action via form, no JS required */}
                      <form action={archiveProductAction.bind(null, product.id) as any}>
                        <Button
                          type="submit"
                          variant="ghost"
                          size="icon"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          title="Archive product"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center py-20 bg-white border border-dashed rounded-xl">
          <div className="h-16 w-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Package className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900">No products yet</h3>
          <p className="text-gray-500 mt-1 max-w-sm mx-auto">
            You haven&apos;t added any products. Start by creating your first listing.
          </p>
          <Link href="/dashboard/products/new" className="inline-block mt-6">
            <Button>Add Your First Product</Button>
          </Link>
        </div>
      )}
    </div>
  );
}
