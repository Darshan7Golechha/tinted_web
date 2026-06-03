import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const catalogId = searchParams.get("catalogId");

  if (!catalogId) {
    return NextResponse.json({ error: "catalogId is required." }, { status: 400 });
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll(); },
        setAll(list: any) {
          try { list.forEach(({ name, value, options }: any) => cookieStore.set(name, value, options)); }
          catch {}
        },
      },
    }
  );

  // Auth gate
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to download catalogs." }, { status: 401 });
  }

  // Fetch catalog details
  const { data: catalog, error } = await supabase
    .from("seller_catalogs")
    .select("storage_path, name")
    .eq("id", catalogId)
    .single();

  if (error || !catalog) {
    return NextResponse.json({ error: "Catalog not found." }, { status: 404 });
  }

  // Download file content from private Supabase Storage
  const { data, error: downloadError } = await supabase.storage
    .from("catalogs")
    .download(catalog.storage_path);

  if (downloadError || !data) {
    console.error("[CatalogDownload] Storage error:", downloadError?.message);
    return NextResponse.json({ error: "Failed to download catalog file." }, { status: 500 });
  }

  // Sanitise filename
  const safeName = catalog.name.replace(/[^a-zA-Z0-9\s-_]/g, "").replace(/\s+/g, "-");

  // Stream blob response directly to client with attachment headers
  return new Response(data, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${safeName || "catalog"}.pdf"`,
    },
  });
}
