import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { UpgradeToCorporate } from "@/application/corporate/use-cases/UpgradeToCorporate";
import { checkRateLimit } from "@/infrastructure/chat/rate-limit";

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    // Rate limit: 3 requests/hour per user
    const rateCheck = await checkRateLimit(user.id, "corporate-upgrade", [
      { window: "1h", limit: 3 }
    ]);
    if (!rateCheck.success) {
      return NextResponse.json(
        { error: "Too many corporate upgrade attempts. Limit is 3 per hour." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const useCase = new UpgradeToCorporate(supabase);
    const newProfile = await useCase.execute(user.id, body);

    return NextResponse.json({
      data: {
        success: true,
        new_role: newProfile.role,
      }
    });
  } catch (error: any) {
    console.error("[API Corporate Upgrade] Error:", error);
    const status = error.name === "ValidationError" ? 400 : error.name === "ForbiddenError" ? 403 : 500;
    return NextResponse.json(
      { error: error.message || "Failed to upgrade profile" },
      { status }
    );
  }
}
