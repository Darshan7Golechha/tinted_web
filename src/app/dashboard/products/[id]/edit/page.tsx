import { ProductForm } from "@/presentation/components/products/product-form";
import { getProductByIdAction } from "../../actions";
import { notFound } from "next/navigation";

export const metadata = {
  title: "Edit Product | Tinted",
};

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditProductPage({ params }: EditProductPageProps) {
  const { id } = await params;
  const result = await getProductByIdAction(id);

  if (!result.success || !result.product) {
    notFound();
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Edit Product</h1>
        <p className="text-gray-500 mt-2">
          Update your product information, pricing, and media.
        </p>
      </div>
      
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <ProductForm initialData={result.product} />
      </div>
    </div>
  );
}
