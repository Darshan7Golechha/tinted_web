import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseBulkRequestRepository } from "@/infrastructure/bulk-orders/supabase-bulk-request-repository";
import { SupabaseChatRepository } from "@/infrastructure/chat/supabase-chat-repository";
import { CreateBulkQuote } from "@/application/bulk-orders/use-cases/CreateBulkQuote";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";

export async function POST(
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
        { error: { code: "UNAUTHORIZED", message: "Please sign in to create a quote." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const body = await request.json();
    const bulkRepo = new SupabaseBulkRequestRepository(supabase);
    const chatRepo = new SupabaseChatRepository(supabase);
    const useCase = new CreateBulkQuote(bulkRepo, chatRepo);

    const quote = await useCase.execute({
      sellerId: user.id,
      input: {
        ...body,
        bulkRequestId,
      },
    });

    return NextResponse.json({ data: quote }, { status: 201, headers: { "X-Request-ID": requestId } });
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

    console.error("[API Create Quote] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: error?.message || "Failed to create quote." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
