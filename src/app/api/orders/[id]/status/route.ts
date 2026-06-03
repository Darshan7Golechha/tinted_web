import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseOrderRepository } from "@/infrastructure/orders/supabase-order-repository";
import { UpdateOrderStatus } from "@/application/orders/use-cases/UpdateOrderStatus";
import { ValidationError, NotFoundError, ForbiddenError } from "@/domain/shared/errors";
import { OrderStatus } from "@/domain/orders/entities/order";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();
  const { id: orderId } = await params;

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to update order status." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!profile) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "User profile not found." } },
        { status: 403, headers: { "X-Request-ID": requestId } }
      );
    }

    const body = await request.json();
    const { status, tracking_url, estimated_delivery_date } = body;

    if (!status) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Status is required." } },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }

    const orderRepository = new SupabaseOrderRepository(supabase);
    const useCase = new UpdateOrderStatus(orderRepository);

    await useCase.execute({
      orderId,
      requestedStatus: status as OrderStatus,
      userId: user.id,
      userRole: profile.role as "buyer" | "seller" | "admin",
      trackingUrl: tracking_url || null,
      estimatedDeliveryDate: estimated_delivery_date ? new Date(estimated_delivery_date) : null,
    });

    return NextResponse.json(
      { data: { success: true } },
      { status: 200, headers: { "X-Request-ID": requestId } }
    );
  } catch (error: any) {
    if (error instanceof ValidationError) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: error.message } },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }
    if (error instanceof NotFoundError) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: error.message } },
        { status: 404, headers: { "X-Request-ID": requestId } }
      );
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: error.message } },
        { status: 403, headers: { "X-Request-ID": requestId } }
      );
    }

    console.error("[API Order Status PATCH] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: error.message || "Failed to update order status." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
