import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseBulkRequestRepository } from "@/infrastructure/bulk-orders/supabase-bulk-request-repository";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to view this request." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const bulkRepo = new SupabaseBulkRequestRepository(supabase);
    const bulkRequest = await bulkRepo.getBulkRequestById(id);

    if (!bulkRequest) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Bulk order request not found." } },
        { status: 404, headers: { "X-Request-ID": requestId } }
      );
    }

    if (bulkRequest.buyerId !== user.id && bulkRequest.sellerId !== user.id) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "You are not authorized to view this request." } },
        { status: 403, headers: { "X-Request-ID": requestId } }
      );
    }

    return NextResponse.json({ data: bulkRequest }, { status: 200, headers: { "X-Request-ID": requestId } });
  } catch (error: any) {
    console.error("[API Bulk Request GET ID] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to fetch bulk request." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
