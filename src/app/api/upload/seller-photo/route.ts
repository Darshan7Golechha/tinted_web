import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import sharp from "sharp";

export const dynamic = "force-dynamic";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png"]);

// Cover: 1200×400 banner. Profile: 400×400 avatar.
const CONFIGS = {
  cover:   { width: 1200, height: 400,  bucket: "sellers", pathPrefix: "covers" },
  profile: { width: 400,  height: 400,  bucket: "avatars", pathPrefix: "sellers" },
} as const;

type PhotoType = keyof typeof CONFIGS;

export async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") as PhotoType | null;

  if (!type || !(type in CONFIGS)) {
    return NextResponse.json({ error: "Invalid photo type. Use ?type=cover or ?type=profile" }, { status: 400 });
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll(); },
        setAll(list: any[]) {
          try {
            list.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options as Record<string, unknown>)
            );
          } catch {}
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Confirm the user is a seller before accepting uploads.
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
  if (!ALLOWED_TYPES.has(file.type))
    return NextResponse.json({ error: "Only JPEG and PNG images are accepted." }, { status: 415 });
  if (file.size > MAX_BYTES)
    return NextResponse.json({ error: "File must be under 10 MB." }, { status: 413 });

  const cfg = CONFIGS[type];
  let processed: Buffer;
  try {
    processed = await sharp(Buffer.from(await file.arrayBuffer()))
      .resize(cfg.width, cfg.height, { fit: "cover", position: "centre" })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    return NextResponse.json(
      { error: "Could not process image. Please try a different file." },
      { status: 422 }
    );
  }

  const storagePath = `${cfg.pathPrefix}/${user.id}.webp`;
  const { error: uploadError } = await supabase.storage
    .from(cfg.bucket)
    .upload(storagePath, processed, { contentType: "image/webp", upsert: true });

  if (uploadError) {
    console.error(`[SellerPhotoUpload:${type}] Storage error:`, uploadError.message);
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });
  }

  const { data: { publicUrl } } = supabase.storage.from(cfg.bucket).getPublicUrl(storagePath);
  return NextResponse.json({ url: publicUrl });
}
