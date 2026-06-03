import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseOrderRepository } from "@/infrastructure/orders/supabase-order-repository";
import { OrderFilterOptions } from "@/domain/orders/repositories/order-repository";
import { OrderStatus } from "@/domain/orders/entities/order";

export async function GET(request: Request) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();
  const { searchParams } = new URL(request.url);

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to view dashboard orders." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!profile || profile.role !== "seller") {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Only sellers can view dashboard orders." } },
        { status: 403, headers: { "X-Request-ID": requestId } }
      );
    }

    const status = searchParams.get("status") as OrderStatus | null;
    const cursor = searchParams.get("cursor") || undefined;
    const limit = searchParams.get("limit") ? parseInt(searchParams.get("limit")!) : undefined;
    const sort = searchParams.get("sort") === "oldest" ? "oldest" : "newest";

    const filterOptions: OrderFilterOptions = {
      status: status || undefined,
      cursor,
      limit,
      sort,
    };

    const orderRepository = new SupabaseOrderRepository(supabase);
    const orders = await orderRepository.getOrdersForSeller(user.id, filterOptions);

    const nextCursor = orders.length > 0 ? orders[orders.length - 1].id : null;
    const hasMore = limit ? orders.length === limit : false;

    return NextResponse.json(
      {
        data: orders,
        meta: {
          next_cursor: nextCursor,
          has_more: hasMore,
        },
      },
      { status: 200, headers: { "X-Request-ID": requestId } }
    );
  } catch (error: any) {
    console.error("[API Dashboard Orders GET] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to retrieve dashboard orders." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
