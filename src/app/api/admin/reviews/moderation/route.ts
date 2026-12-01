import { NextResponse } from "next/server";
import { checkAdminAuth } from "../../auth-helper";

export async function GET(request: Request) {
  const auth = await checkAdminAuth(request);
  if (auth.errorResponse) return auth.errorResponse;

  const { supabase } = auth;

  try {
    // 1. Fetch flagged product reviews
    const { data: prodReviews, error: pError } = await supabase
      .from("product_reviews")
      .select("id, rating, comment, created_at, buyer_id, moderation_status, products!inner(title, seller_id), profiles:buyer_id(full_name)")
      .in("moderation_status", ["flagged", "held_for_review"])
      .eq("is_removed", false);

    if (pError) throw pError;

    // 2. Fetch flagged vendor reviews
    const { data: vendReviews, error: vError } = await supabase
      .from("vendor_reviews")
      .select("id, rating, comment, created_at, buyer_id, moderation_status, seller_id, profiles:buyer_id(full_name)")
      .in("moderation_status", ["flagged", "held_for_review"])
      .eq("is_removed", false);

    if (vError) throw vError;

    // 3. Compile all seller profile IDs to resolve store names
    const sellerIds = Array.from(new Set([
      ...(prodReviews || []).map((p) => {
        const prod = Array.isArray(p.products) ? p.products[0] : p.products;
        return prod?.seller_id;
      }).filter(Boolean) as string[],
      ...(vendReviews || []).map((v) => v.seller_id),
    ]));

    const sellersMap: Record<string, string> = {};
    if (sellerIds.length > 0) {
      const { data: sellerProfiles } = await supabase
        .from("seller_profiles")
        .select("id, store_name")
        .in("id", sellerIds);

      (sellerProfiles || []).forEach((sp) => {
        sellersMap[sp.id] = sp.store_name;
      });
    }

    // 4. Merge lists
    const merged = [
      ...(prodReviews || []).map((p) => {
        const prod = Array.isArray(p.products) ? p.products[0] : p.products;
        const prof = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
        return {
          id: p.id,
          type: "product",
          rating: p.rating,
          comment: p.comment,
          created_at: p.created_at,
          buyer_name: prof?.full_name || "Anonymous",
          moderation_status: p.moderation_status,
          target_name: prod?.title || "Product",
          seller_name: sellersMap[prod?.seller_id || ""] || "Artisan Shop",
        };
      }),
      ...(vendReviews || []).map((v) => {
        const prof = Array.isArray(v.profiles) ? v.profiles[0] : v.profiles;
        return {
          id: v.id,
          type: "vendor",
          rating: v.rating,
          comment: v.comment,
          created_at: v.created_at,
          buyer_name: prof?.full_name || "Anonymous",
          moderation_status: v.moderation_status,
          target_name: sellersMap[v.seller_id] || "Artisan Shop",
          seller_name: sellersMap[v.seller_id] || "Artisan Shop",
        };
      }),
    ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    return NextResponse.json({ data: merged }, { status: 200 });
  } catch (error: any) {
    console.error("[API Admin Reviews Moderation GET] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to load reviews queue." } },
      { status: 500 }
    );
  }
}
