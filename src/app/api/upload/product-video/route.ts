import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const MAX_BYTES = 100 * 1024 * 1024; // 100 MB
const ALLOWED_TYPES = new Set(["video/mp4", "video/quicktime"]);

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
  if (!ALLOWED_TYPES.has(file.type))
    return NextResponse.json({ error: "Only MP4 and MOV videos are accepted." }, { status: 415 });
  if (file.size > MAX_BYTES)
    return NextResponse.json({ error: "Video must be under 100 MB." }, { status: 413 });

  const ext = file.type === "video/quicktime" ? "mov" : "mp4";
  const uuid = crypto.randomUUID();
  const storagePath = `${user.id}/videos/${uuid}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("product-media")
    .upload(storagePath, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    console.error("[ProductVideoUpload] Storage error:", uploadError.message);
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });
  }

  const { data: { publicUrl } } = supabase.storage.from("product-media").getPublicUrl(storagePath);
  return NextResponse.json({ url: publicUrl });
}
