import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { GetInvoiceDownloadUrl } from "@/application/corporate/use-cases/GetInvoiceDownloadUrl";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: orderId } = await params;

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to view invoices." } },
        { status: 401 }
      );
    }

    const useCase = new GetInvoiceDownloadUrl();
    const downloadUrl = await useCase.execute(orderId, user.id);

    return NextResponse.json(
      { data: { url: downloadUrl } },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[API Order Invoice GET] Error:", error);
    
    if (error.message?.includes("Unauthorized")) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "You are not authorized to access this invoice." } },
        { status: 403 }
      );
    }
    
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: error.message || "Failed to generate download URL." } },
      { status: 500 }
    );
  }
}
