import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { redirect } from "next/navigation";
import WishlistClientPage from "./WishlistClientPage";

export const metadata = {
  title: "My Wishlist | Tinted",
  description: "View and manage your saved handcrafted products.",
};

export default async function WishlistPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirect=/wishlist");
  }

  // Fetch user default wishlist items
  const { data: wishlists } = await supabase
    .from("wishlists")
    .select("id, name, share_token")
    .eq("buyer_id", user.id);

  let items: any[] = [];
  let currentWishlist = wishlists?.[0] || null;

  if (currentWishlist) {
    const { data: rawItems } = await supabase
      .from("wishlist_items")
      .select(`
        id,
        created_at,
        products (
          id,
          title,
          price,
          discounted_price,
          thumbnail_url,
          category,
          is_published,
          is_archived
        )
      `)
      .eq("wishlist_id", currentWishlist.id)
      .order("created_at", { ascending: false });

    items = (rawItems ?? []).map((row: any) => ({
      id: row.id,
      product: row.products,
    }));
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <WishlistClientPage
        initialWishlist={currentWishlist}
        initialItems={items}
      />
    </div>
  );
}
