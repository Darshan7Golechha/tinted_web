import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import sharp from "sharp";
import { detectRealMimeType } from "@/infrastructure/security/file-validation";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_PRODUCT_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: NextRequest) {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll(); },
        setAll(list: any[]) {
          try { list.forEach(({ name, value, options }) => cookieStore.set(name, value, options as Record<string, unknown>)); }
          catch {}
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "seller") {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const form = await request.formData();
  const file = form.get("file") as File | null;

  if (!file) return NextResponse.json({ error: "No file provided." }, { status: 400 });

  if (file.size > MAX_BYTES)
    return NextResponse.json({ error: "File must be under 10 MB." }, { status: 413 });

  const fileBuffer = Buffer.from(await file.arrayBuffer());
  const realMimeType = detectRealMimeType(fileBuffer);

  if (!realMimeType || !ALLOWED_PRODUCT_IMAGE_TYPES.has(realMimeType)) {
    return NextResponse.json(
      { error: "Invalid image format or disguised file content. Only JPEG, PNG, and WebP images are accepted." },
      { status: 415 }
    );
  }

  // Optimise without changing aspect ratio: cap longest edge at 1600px, convert to WebP
  let processed: Buffer;
  try {
    processed = await sharp(fileBuffer)
      .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();
  } catch {
    return NextResponse.json(
      { error: "Could not process image. Please try a different file." },
      { status: 422 }
    );
  }

  const uuid = crypto.randomUUID();
  const storagePath = `${user.id}/${uuid}.webp`;

  const { error: uploadError } = await supabase.storage
    .from("product-media")
    .upload(storagePath, processed, { contentType: "image/webp", upsert: false });

  if (uploadError) {
    console.error("[ProductImageUpload] Storage error:", uploadError.message);
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });
  }

  const { data: { publicUrl } } = supabase.storage.from("product-media").getPublicUrl(storagePath);
  return NextResponse.json({ url: publicUrl });
}
