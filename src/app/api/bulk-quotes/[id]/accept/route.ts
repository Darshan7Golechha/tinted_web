import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseBulkRequestRepository } from "@/infrastructure/bulk-orders/supabase-bulk-request-repository";
import { SupabaseChatRepository } from "@/infrastructure/chat/supabase-chat-repository";
import { AcceptBulkQuote } from "@/application/bulk-orders/use-cases/AcceptBulkQuote";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: quoteId } = await params;
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to accept the quote." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const bulkRepo = new SupabaseBulkRequestRepository(supabase);
    const chatRepo = new SupabaseChatRepository(supabase);
    const useCase = new AcceptBulkQuote(bulkRepo, chatRepo);

    const result = await useCase.execute({
      buyerId: user.id,
      quoteId,
    });

    return NextResponse.json({ data: result }, { status: 200, headers: { "X-Request-ID": requestId } });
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

    console.error("[API Accept Quote] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: error?.message || "Failed to accept quote." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
