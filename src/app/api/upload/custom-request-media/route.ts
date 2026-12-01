import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";

const SIZE_LIMITS = {
  image: 10 * 1024 * 1024, // 10MB
  video: 50 * 1024 * 1024, // 50MB
};

const ALLOWED_MIME_TYPES = {
  "image/jpeg": "image",
  "image/png": "image",
  "image/webp": "image",
  "video/mp4": "video",
  "video/quicktime": "video",
} as const;

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Please sign in to upload files." }, { status: 401 });
    }

    const form = await request.formData();
    const file = form.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "File is required." }, { status: 400 });
    }

    const mimeType = file.type;
    const mappedType = ALLOWED_MIME_TYPES[mimeType as keyof typeof ALLOWED_MIME_TYPES];
    if (!mappedType) {
      return NextResponse.json(
        { error: "Unsupported file type. Accepted: JPEG, PNG, WEBP, MP4, and MOV." },
        { status: 415 }
      );
    }

    const limit = SIZE_LIMITS[mappedType];
    if (file.size > limit) {
      const mbLimit = limit / (1024 * 1024);
      return NextResponse.json(
        { error: `File size exceeds limit (${mbLimit}MB).` },
        { status: 413 }
      );
    }

    const ext = file.name.split(".").pop() || "bin";
    const storagePath = `${user.id}/${crypto.randomUUID()}.${ext}`;

    const fileBuffer = Buffer.from(await file.arrayBuffer());
    
    // Try uploading to custom-request-media or product-images bucket
    let bucketName = "chat-media";
    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(storagePath, fileBuffer, {
        contentType: mimeType,
        upsert: false,
      });

    if (uploadError) {
      console.error("[CustomRequestMediaUpload] Storage upload error:", uploadError.message);
      return NextResponse.json({ error: "Upload failed: " + uploadError.message }, { status: 500 });
    }

    const { data: { publicUrl } } = supabase.storage
      .from(bucketName)
      .getPublicUrl(storagePath);

    return NextResponse.json({ url: publicUrl, type: mappedType });
  } catch (error: any) {
    console.error("[POST /api/upload/custom-request-media] Error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
