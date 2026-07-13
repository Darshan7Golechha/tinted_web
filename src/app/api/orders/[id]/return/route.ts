import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseReturnRepository } from "@/infrastructure/returns/supabase-return-repository";
import { SupabaseOrderRepository } from "@/infrastructure/orders/supabase-order-repository";
import { SubmitReturnRequest } from "@/application/returns/use-cases/SubmitReturnRequest";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";

export async function POST(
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

  const { id: orderId } = await params;

  try {
    const body = await request.json();
    const { reason, images, description } = body;

    const returnRepository = new SupabaseReturnRepository(supabase);
    const orderRepository = new SupabaseOrderRepository(supabase);
    const useCase = new SubmitReturnRequest(returnRepository, orderRepository);

    const returnRequest = await useCase.execute({
      orderId,
      buyerId: user.id,
      reason,
      images,
      description,
    });

    return NextResponse.json({ data: returnRequest }, { status: 201 });
  } catch (error: any) {
    console.error("[API Return Request POST] Error:", error);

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
      { error: { code: "INTERNAL_ERROR", message: "Failed to submit return request." } },
      { status: 500 }
    );
  }
}
