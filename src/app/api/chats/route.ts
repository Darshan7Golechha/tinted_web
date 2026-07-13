import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseChatRepository } from "@/infrastructure/chat/supabase-chat-repository";
import { StartChat } from "@/application/chat/use-cases/StartChat";
import { GetInbox } from "@/application/chat/use-cases/GetInbox";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { participantId, chatType, contextId } = body;

    // Check if current user is a seller (sellers cannot initiate chats)
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role === "seller") {
      return NextResponse.json(
        { error: "Sellers cannot initiate chats. It must be initiated by the buyer." },
        { status: 403 }
      );
    }

    if (!participantId) {
      return NextResponse.json({ error: "participantId is required." }, { status: 400 });
    }

    const repository = new SupabaseChatRepository(supabase);
    const startChatUseCase = new StartChat(repository);

    const result = await startChatUseCase.execute({
      chatType: chatType || "direct",
      contextId,
      participantIds: [user.id, participantId],
    });

    return NextResponse.json({
      data: result.chat,
      meta: { isNew: result.isNew },
    });
  } catch (error: any) {
    console.error("[POST /api/chats] Error:", error.message);
    const status = error.name === "ValidationError" ? 400 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "20", 10);
    const cursor = searchParams.get("cursor") || undefined;

    const repository = new SupabaseChatRepository(supabase);
    const getInboxUseCase = new GetInbox(repository);

    const result = await getInboxUseCase.execute({
      userId: user.id,
      limit,
      cursor,
    });

    return NextResponse.json({
      data: result.chats,
      meta: {
        nextCursor: result.nextCursor,
        hasMore: result.hasMore,
        totalUnread: result.totalUnread,
      },
    });
  } catch (error: any) {
    console.error("[GET /api/chats] Error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
