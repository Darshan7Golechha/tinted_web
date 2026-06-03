import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseOrderRepository } from "@/infrastructure/orders/supabase-order-repository";

export async function GET(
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
        { error: { code: "UNAUTHORIZED", message: "Please sign in to view order details." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    const orderRepository = new SupabaseOrderRepository(supabase);
    const order = await orderRepository.getOrderById(orderId);

    if (!order) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Order not found." } },
        { status: 404, headers: { "X-Request-ID": requestId } }
      );
    }

    // Participant validation
    const isParticipant =
      order.buyerId === user.id ||
      order.sellerId === user.id ||
      profile?.role === "admin";

    if (!isParticipant) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "You are not authorized to view this order." } },
        { status: 403, headers: { "X-Request-ID": requestId } }
      );
    }

    return NextResponse.json(
      { data: order },
      { status: 200, headers: { "X-Request-ID": requestId } }
    );
  } catch (error: any) {
    console.error("[API Order Detail GET] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to retrieve order details." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
