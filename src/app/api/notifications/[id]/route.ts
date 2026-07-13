import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseNotificationRepository } from "@/infrastructure/notifications/supabase-notification-repository";
import { DeleteNotification } from "@/application/notifications/use-cases/DeleteNotification";

export async function DELETE(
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
    const deleteUseCase = new DeleteNotification(repository);
    await deleteUseCase.execute({ id, userId: user.id });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[DELETE /api/notifications/[id]] Error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
