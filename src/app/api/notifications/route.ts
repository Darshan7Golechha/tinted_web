import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseNotificationRepository } from "@/infrastructure/notifications/supabase-notification-repository";
import { ClearAllNotifications } from "@/application/notifications/use-cases/ClearAllNotifications";
import { ALL_NOTIFICATION_TYPES } from "@/domain/notifications/value-objects/NotificationType";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limitParam = searchParams.get("limit");
    const cursor = searchParams.get("cursor") || undefined;
    const isReadParam = searchParams.get("is_read");
    const typeParam = searchParams.get("type");

    let limit = 20;
    if (limitParam) {
      const parsedLimit = parseInt(limitParam, 10);
      if (!isNaN(parsedLimit)) {
        limit = parsedLimit;
      }
    }

    let isRead: boolean | undefined = undefined;
    if (isReadParam === "true") {
      isRead = true;
    } else if (isReadParam === "false") {
      isRead = false;
    }

    let type: string | undefined = undefined;
    if (typeParam) {
      if (!ALL_NOTIFICATION_TYPES.includes(typeParam as unknown as typeof ALL_NOTIFICATION_TYPES[number])) {
        return NextResponse.json(
          { error: `Invalid notification type: ${typeParam}` },
          { status: 400 }
        );
      }
      type = typeParam;
    }

    const repository = new SupabaseNotificationRepository(supabase);
    const result = await repository.getNotifications(user.id, {
      cursor,
      limit,
      isRead,
      type,
    });

    return NextResponse.json({
      data: result.notifications,
      meta: {
        next_cursor: result.nextCursor,
        has_more: result.hasMore,
        unread_count: result.unreadCount,
      },
    });
  } catch (error: any) {
    console.error("[GET /api/notifications] Error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const repository = new SupabaseNotificationRepository(supabase);
    const clearAllUseCase = new ClearAllNotifications(repository);
    await clearAllUseCase.execute({ userId: user.id });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[DELETE /api/notifications] Error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
