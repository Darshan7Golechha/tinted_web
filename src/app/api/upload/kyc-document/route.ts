import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { detectRealMimeType } from "@/infrastructure/security/file-validation";

export const dynamic = "force-dynamic";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_KYC_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

export async function POST(request: NextRequest) {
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

  const form = await request.formData();
  const file = form.get("file") as File | null;
  const documentType = (form.get("documentType") as string) || "id_proof";

  if (!file) return NextResponse.json({ error: "No file provided." }, { status: 400 });

  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "File size must be under 10 MB." }, { status: 413 });
  }

  const fileBuffer = Buffer.from(await file.arrayBuffer());
  const realMimeType = detectRealMimeType(fileBuffer);

  if (!realMimeType || !ALLOWED_KYC_TYPES.has(realMimeType)) {
    return NextResponse.json(
      { error: "Invalid file format or disguised file content. Only PDF, JPEG, and PNG files are allowed." },
      { status: 415 }
    );
  }

  const sanitizeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `kyc-documents/${user.id}/${Date.now()}_${sanitizeName}`;

  const { error: uploadError } = await supabase.storage
    .from("sellers")
    .upload(storagePath, fileBuffer, { contentType: realMimeType, upsert: true });

  if (uploadError) {
    console.error("[KYCDocumentUpload] Storage error:", uploadError.message);
    return NextResponse.json({ error: "Failed to store document. Please try again." }, { status: 500 });
  }

  const { data: { publicUrl } } = supabase.storage.from("sellers").getPublicUrl(storagePath);
  return NextResponse.json({
    url: publicUrl,
    fileName: file.name,
    documentType,
  });
}
