import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseCustomRequestRepository } from "@/infrastructure/orders/supabase-custom-request-repository";
import { RespondToCustomRequest } from "@/application/orders/use-cases/RespondToCustomRequest";
import { ValidationError, ForbiddenError } from "@/domain/shared/errors";

export async function POST(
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
        { error: { code: "UNAUTHORIZED", message: "Please sign in to respond to custom requests." } },
        { status: 401, headers: { "X-Request-ID": correlationId } }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!profile || profile.role !== "seller") {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Only sellers can respond to custom requests." } },
        { status: 403, headers: { "X-Request-ID": correlationId } }
      );
    }

    const { data: sellerProfile } = await supabase
      .from("seller_profiles")
      .select("is_verified")
      .eq("id", user.id)
      .single();

    const isVerified = sellerProfile?.is_verified || false;

    const repository = new SupabaseCustomRequestRepository(supabase);
    const useCase = new RespondToCustomRequest(repository);

    await useCase.execute({
      requestId,
      sellerId: user.id,
      isSellerVerified: isVerified,
    });

    return NextResponse.json(
      { success: true },
      { status: 200, headers: { "X-Request-ID": correlationId } }
    );
  } catch (error: any) {
    if (error instanceof ValidationError) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: error.message } },
        { status: 400, headers: { "X-Request-ID": correlationId } }
      );
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: error.message } },
        { status: 403, headers: { "X-Request-ID": correlationId } }
      );
    }

    console.error("[API Respond Custom Request POST] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to respond to custom request." } },
      { status: 500, headers: { "X-Request-ID": correlationId } }
    );
  }
}
