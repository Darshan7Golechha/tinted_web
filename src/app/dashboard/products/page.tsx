import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { getProductsBySellerAction } from "./actions";
import ProductsTableClient from "./ProductsTableClient";

export const metadata = { title: "My Products | Tinted Dashboard" };

export default async function ProductsPage() {
  const result   = await getProductsBySellerAction();
  const products = result.success ? result.products ?? [] : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-display text-gray-900">Products</h1>
        <p className="text-gray-500 text-sm mt-1">Manage your catalog, prices, and stock levels.</p>
      </div>

      <ProductsTableClient initialProducts={products} />
    </div>
  );
}
