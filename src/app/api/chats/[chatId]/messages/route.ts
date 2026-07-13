import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseChatRepository } from "@/infrastructure/chat/supabase-chat-repository";
import { SendMessage } from "@/application/chat/use-cases/SendMessage";
import { GetChatHistory } from "@/application/chat/use-cases/GetChatHistory";
import { checkRateLimit } from "@/infrastructure/chat/rate-limit";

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

    // 1. Enforce rate limits (30 msgs/min, 200 msgs/hr)
    const rateCheck = await checkRateLimit(user.id, "send-message", [
      { window: "1 m", limit: 30 },
      { window: "1 h", limit: 200 },
    ]);

    if (!rateCheck.success) {
      return NextResponse.json(
        { error: "Too many messages. Please try again later." },
        {
          status: 429,
          headers: {
            "X-RateLimit-Limit": rateCheck.limit?.toString() || "30",
            "X-RateLimit-Remaining": rateCheck.remaining?.toString() || "0",
            "X-RateLimit-Reset": rateCheck.reset?.toString() || "0",
          },
        }
      );
    }

    const body = await request.json();
    const { messageType, content, fileUrl } = body;

    const repository = new SupabaseChatRepository(supabase);
    const sendMessageUseCase = new SendMessage(repository);

    const message = await sendMessageUseCase.execute({
      chatId,
      senderId: user.id,
      messageType: messageType || "text",
      content: content || "",
      fileUrl,
    });

    return NextResponse.json({ data: message });
  } catch (error: any) {
    console.error("[POST /api/chats/[chatId]/messages] Error:", error.message);
    let status = 500;
    if (error.name === "ValidationError") status = 400;
    else if (error.name === "ForbiddenError") status = 403;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { chatId } = await params;
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "30", 10);
    const cursor = searchParams.get("cursor") || undefined;

    const repository = new SupabaseChatRepository(supabase);
    const getHistoryUseCase = new GetChatHistory(repository);

    const result = await getHistoryUseCase.execute({
      chatId,
      userId: user.id,
      limit,
      cursor,
    });

    return NextResponse.json({
      data: result.messages,
      meta: {
        nextCursor: result.nextCursor,
        hasMore: result.hasMore,
      },
      context: result.context,
    });
  } catch (error: any) {
    console.error("[GET /api/chats/[chatId]/messages] Error:", error.message);
    const status = error.name === "ForbiddenError" ? 403 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}
