import { NextResponse } from "next/server";
import { checkAdminAuth } from "../auth-helper";
import { kycDecrypt } from "@/lib/crypto";

export async function GET(request: Request) {
  const auth = await checkAdminAuth(request);
  if (auth.errorResponse) return auth.errorResponse;

  const { supabase } = auth;

  try {
    // 1. Fetch pending KYC seller profiles with related profiles and seller_kyc data
    const { data: queue, error } = await supabase
      .from("seller_profiles")
      .select(`
        id,
        store_name,
        store_slug,
        kyc_status,
        created_at,
        profiles (
          email,
          full_name,
          legal_name
        ),
        seller_kyc (
          pan_encrypted,
          bank_account_encrypted,
          bank_ifsc,
          bank_account_name,
          gst_number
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

    // 3. Decrypt sensitive data and assemble queue response
    const result = (queue || []).map((s: any) => {
      const profile = s.profiles || {};
      const kyc = Array.isArray(s.seller_kyc) ? s.seller_kyc[0] : s.seller_kyc;

      let pan = "";
      let bank_account_no = "";

      if (kyc?.pan_encrypted) {
        try {
          pan = kycDecrypt(kyc.pan_encrypted);
        } catch (err: any) {
          console.error(`[KYC Queue] Failed to decrypt PAN for seller ${s.id}:`, err.message);
        }
      }

      if (kyc?.bank_account_encrypted) {
        try {
          bank_account_no = kycDecrypt(kyc.bank_account_encrypted);
        } catch (err: any) {
          console.error(`[KYC Queue] Failed to decrypt Bank Account for seller ${s.id}:`, err.message);
        }
      }

      return {
        id: s.id,
        store_name: s.store_name,
        store_slug: s.store_slug,
        kyc_status: s.kyc_status,
        created_at: s.created_at,
        legal_name: kyc?.bank_account_name || profile.legal_name || profile.full_name || s.store_name,
        email: profile.email || "",
        pan: pan,
        bank_account_no: bank_account_no,
        bank_ifsc: kyc?.bank_ifsc || "",
        bank_name: kyc?.bank_account_name || "",
        gst_number: kyc?.gst_number || "",
        documents: documentsMap[s.id] || [],
      };
    });

    return NextResponse.json({ data: result }, { status: 200 });
  } catch (error: any) {
    console.error("[API Admin KYC Queue GET] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to load KYC queue." } },
      { status: 500 }
    );
  }
}
