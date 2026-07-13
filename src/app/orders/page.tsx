import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseOrderRepository } from "@/infrastructure/orders/supabase-order-repository";
import { SupabaseCustomRequestRepository } from "@/infrastructure/orders/supabase-custom-request-repository";
import BuyerOrdersClient from "./BuyerOrdersClient";

export const metadata = {
  title: "My Orders — Tinted",
  description: "Track and manage your order history.",
};

export default async function OrderHistoryPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirect=/orders");
  }

  const orderRepository = new SupabaseOrderRepository(supabase);
  const customRequestRepository = new SupabaseCustomRequestRepository(supabase);

  // Fetch orders and custom requests in parallel
  const [orders, customRequests] = await Promise.all([
    orderRepository.getOrdersForBuyer(user.id),
    customRequestRepository.getCustomRequestsForBuyer(user.id),
  ]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <BuyerOrdersClient initialOrders={orders} initialCustomRequests={customRequests} />
    </div>
  );
}
