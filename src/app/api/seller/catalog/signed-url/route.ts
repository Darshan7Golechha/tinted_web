import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    { error: "This endpoint is deprecated. Use /api/seller/catalog/download instead." },
    { status: 410 }
  );
}
