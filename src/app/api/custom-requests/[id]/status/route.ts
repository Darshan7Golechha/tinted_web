import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: requestId } = await params;
  const correlationId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to update request status." } },
        { status: 401, headers: { "X-Request-ID": correlationId } }
      );
    }

    const body = await request.json();
    const { status } = body;

    const allowedStatuses = ["open", "fulfilled", "cancelled"];
    if (!status || !allowedStatuses.includes(status)) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Invalid request status. Allowed: open, fulfilled, cancelled." } },
        { status: 400, headers: { "X-Request-ID": correlationId } }
      );
    }

    // Verify ownership
    const { data: existingReq, error: findError } = await supabase
      .from("custom_order_requests")
      .select("id, buyer_id")
      .eq("id", requestId)
      .single();

    if (findError || !existingReq) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Custom request not found." } },
        { status: 404, headers: { "X-Request-ID": correlationId } }
      );
    }

    if (existingReq.buyer_id !== user.id) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Only the buyer who created this request can change its status." } },
        { status: 403, headers: { "X-Request-ID": correlationId } }
      );
    }

    const { data: updated, error: updateError } = await supabase
      .from("custom_order_requests")
      .update({ status })
      .eq("id", requestId)
      .select()
      .single();

    if (updateError) {
      throw new Error(`Failed to update custom request status: ${updateError.message}`);
    }

    return NextResponse.json(
      { success: true, status: updated.status },
      { status: 200, headers: { "X-Request-ID": correlationId } }
    );
  } catch (error: any) {
    console.error("[API Custom Request Status PATCH] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: error.message || "Failed to update custom request status." } },
      { status: 500, headers: { "X-Request-ID": correlationId } }
    );
  }
}
