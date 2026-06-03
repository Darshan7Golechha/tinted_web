import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

const MAX_PDF_BYTES   = 20 * 1024 * 1024; // 20 MB
const MAX_IMG_BYTES   = 5  * 1024 * 1024; // 5 MB
const MAX_PER_DAY     = 3;
const ALLOWED_IMG     = new Set(["image/jpeg", "image/png"]);

export async function POST(request: NextRequest) {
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

  // ── Auth ──────────────────────────────────────────────────────────────────
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "seller") {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  // ── Rate limit ────────────────────────────────────────────────────────────
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("catalog_upload_logs")
    .select("id", { count: "exact", head: true })
    .eq("seller_id", user.id)
    .gte("uploaded_at", since);

  if ((count ?? 0) >= MAX_PER_DAY) {
    return NextResponse.json(
      { error: "Upload limit reached. You can upload up to 3 catalogs per 24 hours." },
      { status: 429 }
    );
  }

  // ── Parse form ────────────────────────────────────────────────────────────
  const form        = await request.formData();
  const pdfFile     = form.get("file") as File | null;
  const catalogName = (form.get("name") as string | null)?.trim();
  const coverFile   = form.get("cover_image") as File | null;

  if (!pdfFile)     return NextResponse.json({ error: "No PDF file provided." }, { status: 400 });
  if (!catalogName) return NextResponse.json({ error: "Catalog name is required." }, { status: 400 });
  if (pdfFile.type !== "application/pdf")
    return NextResponse.json({ error: "Only PDF files are accepted." }, { status: 415 });
  if (pdfFile.size > MAX_PDF_BYTES)
    return NextResponse.json({ error: "PDF must be under 20 MB." }, { status: 413 });

  if (coverFile) {
    if (!ALLOWED_IMG.has(coverFile.type))
      return NextResponse.json({ error: "Cover image must be JPEG or PNG." }, { status: 415 });
    if (coverFile.size > MAX_IMG_BYTES)
      return NextResponse.json({ error: "Cover image must be under 5 MB." }, { status: 413 });
  }

  // ── Fetch store name for watermark ────────────────────────────────────────
  const { data: sellerProfile } = await supabase
    .from("seller_profiles")
    .select("store_name")
    .eq("id", user.id)
    .single();

  const storeName    = sellerProfile?.store_name ?? "Tinted Seller";
  const watermarkText = `Downloaded from Tinted.in — ${storeName}`;

  // ── Watermark PDF ─────────────────────────────────────────────────────────
  let watermarked: Uint8Array;
  try {
    const pdfBytes = new Uint8Array(await pdfFile.arrayBuffer());
    const pdfDoc   = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    const font     = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontSize  = 9;

    for (const page of pdfDoc.getPages()) {
      const { width } = page.getSize();
      const textWidth  = font.widthOfTextAtSize(watermarkText, fontSize);
      page.drawText(watermarkText, {
        x:       (width - textWidth) / 2,
        y:       14,
        size:    fontSize,
        font,
        color:   rgb(0.5, 0.5, 0.5),
        opacity: 0.6,
      });
    }
    watermarked = await pdfDoc.save();
  } catch (err) {
    console.error("[CatalogUpload] pdf-lib error:", err);
    return NextResponse.json(
      { error: "Could not process the PDF. Please try a different file." },
      { status: 422 }
    );
  }

  // ── Upload PDF ────────────────────────────────────────────────────────────
  const pdfId      = crypto.randomUUID();
  const pdfPath    = `${user.id}/${pdfId}.pdf`;

  const { error: pdfUploadError } = await supabase.storage
    .from("catalogs")
    .upload(pdfPath, watermarked, { contentType: "application/pdf", upsert: false });

  if (pdfUploadError) {
    console.error("[CatalogUpload] PDF storage error:", pdfUploadError.message);
    return NextResponse.json({ error: "PDF upload failed. Please try again." }, { status: 500 });
  }

  // ── Upload cover image (optional) ─────────────────────────────────────────
  let coverImageUrl: string | null = null;

  if (coverFile) {
    const { default: sharp } = await import("sharp");
    let processedCover: Buffer;
    try {
      processedCover = await sharp(Buffer.from(await coverFile.arrayBuffer()))
        .resize(600, 800, { fit: "cover", position: "centre" })
        .webp({ quality: 85 })
        .toBuffer();
    } catch {
      // Non-fatal — proceed without cover image
      processedCover = Buffer.from(await coverFile.arrayBuffer());
    }

    const coverPath = `catalog-covers/${user.id}/${pdfId}.webp`;
    const { error: coverError } = await supabase.storage
      .from("sellers")
      .upload(coverPath, processedCover, { contentType: "image/webp", upsert: false });

    if (!coverError) {
      const { data: { publicUrl } } = supabase.storage.from("sellers").getPublicUrl(coverPath);
      coverImageUrl = publicUrl;
    } else {
      console.warn("[CatalogUpload] Cover upload failed (non-fatal):", coverError.message);
    }
  }

  // ── Insert into seller_catalogs ───────────────────────────────────────────
  const { data: catalog, error: insertError } = await supabase
    .from("seller_catalogs")
    .insert({
      seller_id:       user.id,
      name:            catalogName,
      storage_path:    pdfPath,
      cover_image_url: coverImageUrl,
    })
    .select("id")
    .single();

  if (insertError || !catalog) {
    console.error("[CatalogUpload] Insert error:", insertError?.message);
    // Clean up orphaned PDF
    await supabase.storage.from("catalogs").remove([pdfPath]);
    return NextResponse.json({ error: "Failed to save catalog. Please try again." }, { status: 500 });
  }

  // ── Log upload for rate limiting ──────────────────────────────────────────
  await supabase.from("catalog_upload_logs").insert({ seller_id: user.id });

  return NextResponse.json({ success: true, catalogId: catalog.id });
}

// ── DELETE: remove a catalog ──────────────────────────────────────────────────
export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const catalogId = searchParams.get("id");
  if (!catalogId) return NextResponse.json({ error: "id is required." }, { status: 400 });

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

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  // Fetch catalog to verify ownership and get storage path
  const { data: catalog } = await supabase
    .from("seller_catalogs")
    .select("storage_path, seller_id")
    .eq("id", catalogId)
    .single();

  if (!catalog) return NextResponse.json({ error: "Catalog not found." }, { status: 404 });
  if (catalog.seller_id !== user.id)
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  // Delete from storage
  await supabase.storage.from("catalogs").remove([catalog.storage_path]);

  // Delete DB row
  const { error } = await supabase
    .from("seller_catalogs")
    .delete()
    .eq("id", catalogId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
