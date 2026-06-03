import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseAddressRepository } from "@/infrastructure/cart/supabase-address-repository";
import { ManageAddresses } from "@/application/cart/use-cases/ManageAddresses";
import { ValidationError, NotFoundError } from "@/domain/shared/errors";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();
  const { id: addressId } = await params;

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to update your addresses." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const body = await request.json();
    const repository = new SupabaseAddressRepository(supabase);
    const useCase = new ManageAddresses(repository);

    const updatedAddress = await useCase.update(user.id, addressId, body);

    return NextResponse.json(
      { data: updatedAddress },
      { status: 200, headers: { "X-Request-ID": requestId } }
    );
  } catch (error: any) {
    if (error instanceof ValidationError) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: error.message, details: error.details } },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }
    if (error instanceof NotFoundError) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: error.message } },
        { status: 404, headers: { "X-Request-ID": requestId } }
      );
    }

    console.error("[API Address PUT] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to update address." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();
  const { id: addressId } = await params;

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to update your addresses." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const repository = new SupabaseAddressRepository(supabase);
    const useCase = new ManageAddresses(repository);

    await useCase.delete(user.id, addressId);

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

    console.error("[API Address DELETE] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to delete address." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
