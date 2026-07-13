import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseAddressRepository } from "@/infrastructure/cart/supabase-address-repository";
import { ManageAddresses } from "@/application/cart/use-cases/ManageAddresses";
import { ValidationError } from "@/domain/shared/errors";

export async function GET(request: Request) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to view your address book." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const repository = new SupabaseAddressRepository(supabase);
    const useCase = new ManageAddresses(repository);
    const list = await useCase.list(user.id);

    return NextResponse.json(
      { data: list },
      { status: 200, headers: { "X-Request-ID": requestId } }
    );
  } catch (error: any) {
    console.error("[API Addresses GET] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to retrieve address list." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}

export async function POST(request: Request) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to manage your address book." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const body = await request.json();
    const repository = new SupabaseAddressRepository(supabase);
    const useCase = new ManageAddresses(repository);

    const createdAddress = await useCase.create(user.id, body);

    return NextResponse.json(
      { data: createdAddress },
      { status: 201, headers: { "X-Request-ID": requestId } }
    );
  } catch (error: any) {
    if (error instanceof ValidationError) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: error.message, details: error.details } },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }

    console.error("[API Addresses POST] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: error.message || "Failed to create address." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
