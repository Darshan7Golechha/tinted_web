import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseOrderRepository } from "@/infrastructure/orders/supabase-order-repository";
import { SupabaseCustomRequestRepository } from "@/infrastructure/orders/supabase-custom-request-repository";
import { redirect } from "next/navigation";
import SellerOrdersClient from "./SellerOrdersClient";

export const metadata = {
  title: "Store Orders — Tinted Dashboard",
  description: "Fulfill buyer orders and manage storefront sales.",
};

export default async function SellerOrdersDashboardPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirect=/dashboard/orders");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "seller") {
    redirect("/");
  }

  // Get seller profile to get tags and verification status
  const { data: sellerProfile } = await supabase
    .from("seller_profiles")
    .select("specialization_tags, is_verified")
    .eq("id", user.id)
    .single();

  const isVerified = sellerProfile?.is_verified || false;
  const specializationTags = sellerProfile?.specialization_tags || [];

  const orderRepository = new SupabaseOrderRepository(supabase);
  const customRequestRepository = new SupabaseCustomRequestRepository(supabase);

  // Fetch orders and category-matching custom requests in parallel
  const [orders, customRequests] = await Promise.all([
    orderRepository.getOrdersForSeller(user.id),
    customRequestRepository.getCustomRequestsForSellerCategory(specializationTags),
  ]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <SellerOrdersClient
        initialOrders={orders}
        initialCustomRequests={customRequests}
        isVerified={isVerified}
        sellerId={user.id}
      />
    </div>
  );
}
