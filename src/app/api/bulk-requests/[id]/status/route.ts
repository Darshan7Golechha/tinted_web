import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseBulkRequestRepository } from "@/infrastructure/bulk-orders/supabase-bulk-request-repository";
import { SupabaseChatRepository } from "@/infrastructure/chat/supabase-chat-repository";
import { UpdateBulkRequestStatus } from "@/application/bulk-orders/use-cases/UpdateBulkRequestStatus";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: bulkRequestId } = await params;
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to update status." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const body = await request.json();
    const { status, reason } = body;

    if (!status) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Status parameter is required." } },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }

    const bulkRepo = new SupabaseBulkRequestRepository(supabase);
    const chatRepo = new SupabaseChatRepository(supabase);
    const useCase = new UpdateBulkRequestStatus(bulkRepo, chatRepo);

    const updatedRequest = await useCase.execute({
      userId: user.id,
      bulkRequestId,
      nextStatus: status,
      reason,
    });

    return NextResponse.json({ data: updatedRequest }, { status: 200, headers: { "X-Request-ID": requestId } });
  } catch (error: any) {
    if (error instanceof ValidationError) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: error.message } },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: error.message } },
        { status: 403, headers: { "X-Request-ID": requestId } }
      );
    }
    if (error instanceof NotFoundError) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: error.message } },
        { status: 404, headers: { "X-Request-ID": requestId } }
      );
    }

    console.error("[API Update Bulk Status] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: error?.message || "Failed to update bulk status." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
