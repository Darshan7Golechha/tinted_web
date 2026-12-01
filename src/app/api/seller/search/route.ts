import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.trim() || "";

    if (!query || query.length < 2) {
      return NextResponse.json({ products: [], orders: [] });
    }

    // 1. Search products
    const { data: products } = await supabase
      .from("products")
      .select("id, title, category, price, thumbnail_url, product_type, is_published")
      .eq("seller_id", user.id)
      .eq("is_archived", false)
      .or(`title.ilike.%${query}%,category.ilike.%${query}%,product_type.ilike.%${query}%`)
      .limit(5);

    // 2. Search seller orders
    const { data: orders } = await supabase
      .from("orders")
      .select(`
        id,
        status,
        total_price,
        created_at,
        profiles:buyer_id (
          full_name,
          email
        )
      `)
      .eq("seller_id", user.id)
      .or(`id.ilike.%${query}%,status.ilike.%${query}%`)
      .order("created_at", { ascending: false })
      .limit(5);

    const formattedOrders = (orders || []).map((o: any) => ({
      id: o.id,
      status: o.status,
      totalPrice: Number(o.total_price),
      createdAt: o.created_at,
      buyerName: (Array.isArray(o.profiles) ? o.profiles[0] : o.profiles)?.full_name || "Customer",
    }));

    return NextResponse.json({
      products: products || [],
      orders: formattedOrders,
    });
  } catch (error: any) {
    console.error("[GET /api/seller/search] Error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
