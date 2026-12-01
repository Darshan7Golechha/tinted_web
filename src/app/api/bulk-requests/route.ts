import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseBulkRequestRepository } from "@/infrastructure/bulk-orders/supabase-bulk-request-repository";
import { SupabaseChatRepository } from "@/infrastructure/chat/supabase-chat-repository";
import { SubmitBulkRequest } from "@/application/bulk-orders/use-cases/SubmitBulkRequest";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";

export async function POST(request: Request) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to submit a bulk request." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const body = await request.json();
    const bulkRepo = new SupabaseBulkRequestRepository(supabase);
    const chatRepo = new SupabaseChatRepository(supabase);
    const useCase = new SubmitBulkRequest(bulkRepo, chatRepo, supabase);

    const result = await useCase.execute({
      buyerId: user.id,
      input: body,
    });

    return NextResponse.json({ data: result }, { status: 201, headers: { "X-Request-ID": requestId } });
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

    console.error("[API Bulk Request POST] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: error?.message || "Failed to submit bulk request." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}

export async function GET(request: Request) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to view bulk requests." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const { searchParams } = new URL(request.url);
    const role = searchParams.get("role") || "buyer";

    const bulkRepo = new SupabaseBulkRequestRepository(supabase);
    const requests =
      role === "seller"
        ? await bulkRepo.getBulkRequestsForSeller(user.id)
        : await bulkRepo.getBulkRequestsForBuyer(user.id);

    return NextResponse.json({ data: requests }, { status: 200, headers: { "X-Request-ID": requestId } });
  } catch (error: any) {
    console.error("[API Bulk Request GET] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to fetch bulk requests." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
