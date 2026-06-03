import { ProductForm } from "@/presentation/components/products/product-form";

export const metadata = {
  title: "Add New Product | Tinted",
  description: "Create a new product listing",
};

export default function NewProductPage() {
  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Add New Product</h1>
      </div>
      
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <ProductForm />
      </div>
    </div>
  );
}
