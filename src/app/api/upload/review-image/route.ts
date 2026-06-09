import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import sharp from "sharp";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png"]);

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const form = await request.formData();
    const file = form.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only JPEG and PNG images are accepted." },
        { status: 415 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "File must be under 5 MB." }, { status: 413 });
    }

    // Optimize without changing aspect ratio: cap longest edge at 1200px, convert to WebP
    let processed: Buffer;
    try {
      processed = await sharp(Buffer.from(await file.arrayBuffer()))
        .resize(1200, 1200, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 85 })
        .toBuffer();
    } catch (err) {
      console.error("[ReviewImageUpload] Sharp processing error:", err);
      return NextResponse.json(
        { error: "Could not process image. Please try a different file." },
        { status: 422 }
      );
    }

    const uuid = crypto.randomUUID();
    const storagePath = `${user.id}/${uuid}.webp`;

    const { error: uploadError } = await supabase.storage
      .from("review-media")
      .upload(storagePath, processed, { contentType: "image/webp", upsert: false });

    if (uploadError) {
      console.error("[ReviewImageUpload] Storage error:", uploadError.message);
      return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });
    }

    const { data: { publicUrl } } = supabase.storage.from("review-media").getPublicUrl(storagePath);
    return NextResponse.json({ url: publicUrl });
  } catch (error) {
    console.error("[ReviewImageUpload] Unexpected error:", error);
    return NextResponse.json({ error: "Failed to upload image." }, { status: 500 });
  }
}
