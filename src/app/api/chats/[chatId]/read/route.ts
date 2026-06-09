import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseChatRepository } from "@/infrastructure/chat/supabase-chat-repository";
import { MarkMessagesAsRead } from "@/application/chat/use-cases/MarkMessagesAsRead";

interface RouteParams {
  params: Promise<{
    chatId: string;
  }>;
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { chatId } = await params;
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const repository = new SupabaseChatRepository(supabase);
    const markReadUseCase = new MarkMessagesAsRead(repository);

    await markReadUseCase.execute({
      chatId,
      userId: user.id,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[POST /api/chats/[chatId]/read] Error:", error.message);
    const status = error.name === "ForbiddenError" ? 403 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}
