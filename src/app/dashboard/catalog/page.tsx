import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { redirect } from "next/navigation";
import CatalogManager from "./CatalogManager";

export const metadata = { title: "My Catalogs | Tinted Dashboard" };

export default async function CatalogPage() {
  const supabase = (await createServerSupabaseClient()) as any;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "seller") redirect("/");

  // Fetch existing catalogs
  const { data: catalogs } = await supabase
    .from("seller_catalogs")
    .select("id, name, cover_image_url, created_at")
    .eq("seller_id", user.id)
    .order("created_at", { ascending: false });

  // Uploads today
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count: uploadsToday } = await supabase
    .from("catalog_upload_logs")
    .select("id", { count: "exact", head: true })
    .eq("seller_id", user.id)
    .gte("uploaded_at", since);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Catalogs</h1>
        <p className="text-gray-500 mt-1 text-sm">
          Upload PDF catalogs that buyers can browse and download from your storefront.
          Each catalog is automatically watermarked.
        </p>
      </div>

      <CatalogManager
        catalogs={catalogs ?? []}
        uploadsToday={uploadsToday ?? 0}
      />
    </div>
  );
}
