import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseCustomRequestRepository } from "@/infrastructure/orders/supabase-custom-request-repository";
import { SubmitCustomRequest } from "@/application/orders/use-cases/SubmitCustomRequest";
import { ValidationError, ForbiddenError } from "@/domain/shared/errors";

export async function POST(request: Request) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to submit custom requests." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .single();

    if (!profile || !profile.is_active) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Your account is suspended." } },
        { status: 403, headers: { "X-Request-ID": requestId } }
      );
    }

    const body = await request.json();

    const customRequestRepository = new SupabaseCustomRequestRepository(supabase);
    const useCase = new SubmitCustomRequest(customRequestRepository);

    const result = await useCase.execute({
      buyerId: user.id,
      buyerRole: profile.role,
      request: body,
    });

    return NextResponse.json(
      { data: result },
      { status: 201, headers: { "X-Request-ID": requestId } }
    );
  } catch (error: any) {
    if (error instanceof ValidationError) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: error.message, errors: error.details } },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: error.message } },
        { status: 403, headers: { "X-Request-ID": requestId } }
      );
    }

    console.error("[API Custom Requests POST] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to submit custom request." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}

export async function GET(request: Request) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to view custom requests." } },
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
        { error: { code: "NOT_FOUND", message: "Profile not found." } },
        { status: 404, headers: { "X-Request-ID": requestId } }
      );
    }

    const repository = new SupabaseCustomRequestRepository(supabase);
    let requests = [];

    if (profile.role === "seller") {
      const { data: sellerProfile } = await supabase
        .from("seller_profiles")
        .select("specialization_tags")
        .eq("id", user.id)
        .single();

      const tags = sellerProfile?.specialization_tags || [];
      requests = await repository.getCustomRequestsForSellerCategory(tags);
    } else {
      requests = await repository.getCustomRequestsForBuyer(user.id);
    }

    return NextResponse.json(
      { data: requests },
      { status: 200, headers: { "X-Request-ID": requestId } }
    );
  } catch (error: any) {
    console.error("[API Custom Requests GET] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to fetch custom requests." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
