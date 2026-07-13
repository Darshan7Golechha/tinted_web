import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseReturnRepository } from "@/infrastructure/returns/supabase-return-repository";
import { SupabaseOrderRepository } from "@/infrastructure/orders/supabase-order-repository";
import { SupabaseDisputeRepository } from "@/infrastructure/disputes/supabase-dispute-repository";
import { RespondToReturn } from "@/application/returns/use-cases/RespondToReturn";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createServerSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Unauthorized. Please log in." } },
      { status: 401 }
    );
  }

  const { id: returnRequestId } = await params;

  try {
    const body = await request.json();
    const { action, response } = body;

    const returnRepository = new SupabaseReturnRepository(supabase);
    const orderRepository = new SupabaseOrderRepository(supabase);
    const disputeRepository = new SupabaseDisputeRepository(supabase);
    const useCase = new RespondToReturn(returnRepository, orderRepository, disputeRepository);

    await useCase.execute({
      returnRequestId,
      sellerId: user.id,
      action,
      response,
    });

    return NextResponse.json({ data: { success: true, message: `Return request ${action}ed successfully.` } }, { status: 200 });
  } catch (error: any) {
    console.error("[API Respond Return PATCH] Error:", error);

    if (error instanceof ValidationError) {
      return NextResponse.json({ error: { code: "BAD_REQUEST", message: error.message } }, { status: 400 });
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json({ error: { code: "FORBIDDEN", message: error.message } }, { status: 403 });
    }
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: error.message } }, { status: 404 });
    }

    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to respond to return request." } },
      { status: 500 }
    );
  }
}
