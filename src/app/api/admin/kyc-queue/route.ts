import { NextResponse } from "next/server";
import { checkAdminAuth } from "../auth-helper";

export async function GET(request: Request) {
  const auth = await checkAdminAuth(request);
  if (auth.errorResponse) return auth.errorResponse;

  const { supabase } = auth;

  try {
    // 1. Fetch pending KYC seller profiles
    const { data: queue, error } = await supabase
      .from("seller_profiles")
      .select(`
        id,
        store_name,
        store_slug,
        kyc_status,
        created_at,
        profiles!inner (
          legal_name,
          email,
          pan,
          bank_account_no,
          bank_ifsc,
          bank_name
        )
      `)
      .eq("kyc_status", "submitted")
      .order("created_at", { ascending: true });

    if (error) throw error;

    // 2. Fetch all seller documents matching these IDs
    const sellerIds = (queue || []).map((s) => s.id);
    const documentsMap: Record<string, any[]> = {};

    if (sellerIds.length > 0) {
      const { data: docs, error: docsError } = await supabase
        .from("seller_documents")
        .select("*")
        .in("seller_id", sellerIds);

      if (!docsError && docs) {
        docs.forEach((d) => {
          documentsMap[d.seller_id] = documentsMap[d.seller_id] || [];
          documentsMap[d.seller_id].push(d);
        });
      }
    }

    // 3. Combine profiles and documents
    const result = (queue || []).map((s) => ({
      id: s.id,
      store_name: s.store_name,
      store_slug: s.store_slug,
      kyc_status: s.kyc_status,
      created_at: s.created_at,
      legal_name: (s.profiles as any)?.legal_name || "",
      email: (s.profiles as any)?.email || "",
      pan: (s.profiles as any)?.pan || "",
      bank_account_no: (s.profiles as any)?.bank_account_no || "",
      bank_ifsc: (s.profiles as any)?.bank_ifsc || "",
      bank_name: (s.profiles as any)?.bank_name || "",
      documents: documentsMap[s.id] || [],
    }));

    return NextResponse.json({ data: result }, { status: 200 });
  } catch (error: any) {
    console.error("[API Admin KYC Queue GET] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to load KYC queue." } },
      { status: 500 }
    );
  }
}
