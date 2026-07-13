import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseNotificationRepository } from "@/infrastructure/notifications/supabase-notification-repository";
import { MarkAsRead } from "@/application/notifications/use-cases/MarkAsRead";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const repository = new SupabaseNotificationRepository(supabase);
    const markAsReadUseCase = new MarkAsRead(repository);
    await markAsReadUseCase.execute({ id, userId: user.id });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[PATCH /api/notifications/[id]/read] Error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
