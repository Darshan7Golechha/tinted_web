import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseNotificationRepository } from "@/infrastructure/notifications/supabase-notification-repository";
import { MarkAllAsRead } from "@/application/notifications/use-cases/MarkAllAsRead";

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const repository = new SupabaseNotificationRepository(supabase);
    const markAllAsReadUseCase = new MarkAllAsRead(repository);
    await markAllAsReadUseCase.execute({ userId: user.id });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[PATCH /api/notifications/read-all] Error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
