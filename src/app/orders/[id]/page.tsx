import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseOrderRepository } from "@/infrastructure/orders/supabase-order-repository";
import { redirect, notFound } from "next/navigation";
import OrderDetailClient from "./OrderDetailClient";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function OrderDetailPage({ params }: Props) {
  const { id: orderId } = await params;

  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?redirect=/orders/${orderId}`);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const orderRepository = new SupabaseOrderRepository(supabase);
  const order = await orderRepository.getOrderById(orderId);

  if (!order) {
    notFound();
  }

  // Participant validation
  const isParticipant =
    order.buyerId === user.id ||
    order.sellerId === user.id ||
    profile?.role === "admin";

  if (!isParticipant) {
    redirect("/orders");
  }

  // Fetch product reviews written by the buyer for this order
  const { data: reviewedItems } = await supabase
    .from("product_reviews")
    .select("product_id")
    .eq("order_id", orderId)
    .eq("buyer_id", user.id);

  const initialReviewedProductIds = reviewedItems?.map((r) => r.product_id) || [];

  // Cancel window validation
  const twoHoursMs = 2 * 60 * 60 * 1000;
  const isCancelable =
    (order.status === "paid" || order.status === "accepted") &&
    (Date.now() - order.createdAt.getTime()) < twoHoursMs;

  return (
    <OrderDetailClient
      order={order}
      isCancelable={isCancelable}
      initialReviewedProductIds={initialReviewedProductIds}
    />
  );
}
