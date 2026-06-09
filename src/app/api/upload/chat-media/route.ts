import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseChatRepository } from "@/infrastructure/chat/supabase-chat-repository";

const SIZE_LIMITS = {
  image: 10 * 1024 * 1024, // 10MB
  video: 50 * 1024 * 1024, // 50MB
  pdf: 20 * 1024 * 1024,   // 20MB
};

const ALLOWED_MESSAGES_TYPES = {
  "image/jpeg": "image",
  "image/png": "image",
  "video/mp4": "video",
  "video/quicktime": "video",
  "application/pdf": "pdf",
} as const;

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const form = await request.formData();
    const chatId = form.get("chatId") as string;
    const messageId = (form.get("messageId") as string) || crypto.randomUUID();
    const file = form.get("file") as File | null;

    if (!chatId || !file) {
      return NextResponse.json(
        { error: "chatId and file are required parameters." },
        { status: 400 }
      );
    }

    // 1. Verify user is participant in the chat
    const repository = new SupabaseChatRepository(supabase);
    const isMember = await repository.isParticipant(chatId, user.id);
    if (!isMember) {
      return NextResponse.json(
        { error: "You are not a participant in this chat." },
        { status: 403 }
      );
    }

    // 2. Validate MIME type
    const mimeType = file.type;
    const mappedType = ALLOWED_MESSAGES_TYPES[mimeType as keyof typeof ALLOWED_MESSAGES_TYPES];
    if (!mappedType) {
      return NextResponse.json(
        { error: "Unsupported file type. Accepted: JPEG, PNG, MP4, MOV, and PDF." },
        { status: 415 }
      );
    }

    // 3. Validate size limits
    const limit = SIZE_LIMITS[mappedType];
    if (file.size > limit) {
      const mbLimit = limit / (1024 * 1024);
      return NextResponse.json(
        { error: `File is too large. Maximum size allowed: ${mbLimit} MB.` },
        { status: 413 }
      );
    }

    // 4. Extract extension and generate unique filename
    const originalName = file.name || "file";
    const ext = originalName.split(".").pop() || (mappedType === "pdf" ? "pdf" : "bin");
    const uniqueId = crypto.randomUUID();
    const storagePath = `${chatId}/${messageId}/${uniqueId}.${ext}`;

    // 5. Upload buffer to Supabase Storage
    const fileBuffer = Buffer.from(await file.arrayBuffer());
    const { error: uploadError } = await supabase.storage
      .from("chat-media")
      .upload(storagePath, fileBuffer, {
        contentType: mimeType,
        upsert: false,
      });

    if (uploadError) {
      console.error("[ChatMediaUpload] Storage upload error:", uploadError.message);
      return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });
    }

    // 6. Retrieve public URL
    const { data: { publicUrl } } = supabase.storage
      .from("chat-media")
      .getPublicUrl(storagePath);

    return NextResponse.json({ url: publicUrl });
  } catch (error: any) {
    console.error("[POST /api/upload/chat-media] Error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
