import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseLedgerRepository } from "@/infrastructure/payments/supabase-ledger-repository";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Unauthorized. Please log in." } },
        { status: 401 }
      );
    }

    // Admin authorization check
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin") {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Access denied. Admin role required." } },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { sellerId, amountPaise } = body;

    if (!sellerId || !amountPaise || amountPaise <= 0) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid sellerId or amountPaise." } },
        { status: 400 }
      );
    }

    // Use service role client as ledger writes are RLS restricted to service_role only
    const serviceRoleSupabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
    const ledgerRepository = new SupabaseLedgerRepository(serviceRoleSupabase);
    
    // Get the current running balance to ensure we don't disburse more than outstanding
    const currentBalance = await ledgerRepository.getRunningBalance(sellerId);
    if (currentBalance <= 0) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Seller has no outstanding balance to disburse." } },
        { status: 400 }
      );
    }

    const disburseAmount = Math.min(amountPaise, currentBalance);

    await ledgerRepository.append({
      entryType: "payout_disbursed",
      orderId: null,
      paymentId: null,
      sellerId,
      buyerId: null,
      amountPaise: -disburseAmount,
      description: `Manual payout of ₹${(disburseAmount / 100).toFixed(2)} disbursed`,
      metadata: {
        disbursed_by: user.id,
        disbursed_at: new Date().toISOString(),
      },
    });

    return NextResponse.json({
      data: {
        success: true,
        message: `Manual payout of ₹${(disburseAmount / 100).toFixed(2)} logged successfully.`,
      }
    }, { status: 201 });
  } catch (error: any) {
    console.error("[API Admin Payout Disburse POST] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to record payout disbursement." } },
      { status: 500 }
    );
  }
}
