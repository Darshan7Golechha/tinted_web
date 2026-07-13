import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseCustomRequestRepository } from "@/infrastructure/orders/supabase-custom-request-repository";
import { SubmitBulkEnquiry } from "@/application/orders/use-cases/SubmitBulkEnquiry";
import { ValidationError, ForbiddenError } from "@/domain/shared/errors";

export async function POST(request: Request) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to submit bulk enquiries." } },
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
    const useCase = new SubmitBulkEnquiry(customRequestRepository);

    const result = await useCase.execute({
      buyerId: user.id,
      buyerRole: profile.role,
      enquiry: body,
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

    console.error("[API Bulk Enquiries POST] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to submit bulk enquiry." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
