import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseOrderRepository } from "@/infrastructure/orders/supabase-order-repository";
import { AutoProcessOrders } from "@/application/orders/use-cases/AutoProcessOrders";

export async function POST(request: Request) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  try {
    // Cron operations use the admin supabase client to bypass standard RLS checks
    const supabase = await createAdminSupabaseClient();
    const orderRepository = new SupabaseOrderRepository(supabase);
    const useCase = new AutoProcessOrders(orderRepository);

    const result = await useCase.execute();

    return NextResponse.json(
      {
        data: {
          success: true,
          completed_count: result.completedCount,
          cancelled_count: result.cancelledCount,
        },
      },
      { status: 200, headers: { "X-Request-ID": requestId } }
    );
  } catch (error: any) {
    console.error("[API Cron Orders] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: error.message || "Failed to process cron jobs." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}

export async function GET(request: Request) {
  return POST(request);
}
