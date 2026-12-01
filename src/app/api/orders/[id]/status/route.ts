import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseOrderRepository } from "@/infrastructure/orders/supabase-order-repository";
import { UpdateOrderStatus } from "@/application/orders/use-cases/UpdateOrderStatus";
import { ValidationError, NotFoundError, ForbiddenError } from "@/domain/shared/errors";
import { OrderStatus } from "@/domain/orders/entities/order";

import { SupabaseNotificationRepository } from "@/infrastructure/notifications/supabase-notification-repository";
import { ResendEmailService } from "@/infrastructure/notifications/email/ResendEmailService";
import { NotificationDispatchService } from "@/domain/notifications/services/NotificationDispatchService";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();
  const { id: orderId } = await params;

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to update order status." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!profile) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "User profile not found." } },
        { status: 403, headers: { "X-Request-ID": requestId } }
      );
    }

    const body = await request.json();
    const { status, tracking_url, tracking_id, estimated_delivery_date } = body;

    if (!status) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Status is required." } },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }

    const orderRepository = new SupabaseOrderRepository(supabase);
    const useCase = new UpdateOrderStatus(orderRepository);

    await useCase.execute({
      orderId,
      requestedStatus: status as OrderStatus,
      userId: user.id,
      userRole: profile.role as "buyer" | "seller" | "admin",
      trackingUrl: tracking_url || null,
      trackingId: tracking_id || null,
      estimatedDeliveryDate: estimated_delivery_date ? new Date(estimated_delivery_date) : null,
    });

    // Dispatch notification to buyer when order status transitions
    try {
      const fetchedOrder = await orderRepository.getOrderById(orderId);
      if (fetchedOrder && fetchedOrder.buyerId) {
        const notificationRepo = new SupabaseNotificationRepository(supabase);
        const emailService = new ResendEmailService();
        const dispatchService = new NotificationDispatchService(notificationRepo, emailService, supabase);

        const shortId = orderId.slice(0, 8);

        if (status === "shipped") {
          const trackingInfo = tracking_id ? `Tracking ID: ${tracking_id}. ` : "";
          const deliveryInfo = estimated_delivery_date
            ? `Est. Delivery: ${new Date(estimated_delivery_date).toLocaleDateString()}. `
            : "";

          await dispatchService.dispatch(
            fetchedOrder.buyerId,
            "order_shipped",
            "🚚 Your Order Has Been Shipped!",
            `Your order #${shortId} has been shipped! ${trackingInfo}${deliveryInfo}Click to view live tracking details.`,
            `/orders/${orderId}`,
            { orderId, trackingId: tracking_id, trackingUrl: tracking_url }
          );
        } else if (status === "delivered") {
          await dispatchService.dispatch(
            fetchedOrder.buyerId,
            "order_delivered",
            "🎁 Your Order Has Been Delivered!",
            `Your order #${shortId} has been delivered. We hope you love your artisan handcrafted purchase!`,
            `/orders/${orderId}`,
            { orderId }
          );
        } else if (status === "accepted") {
          await dispatchService.dispatch(
            fetchedOrder.buyerId,
            "order_accepted",
            "✅ Order Accepted by Artisan",
            `Your order #${shortId} has been accepted by the artisan and is being prepared for fulfillment.`,
            `/orders/${orderId}`,
            { orderId }
          );
        } else if (status === "declined" || status === "cancelled") {
          await dispatchService.dispatch(
            fetchedOrder.buyerId,
            "order_declined",
            "❌ Order Status Update",
            `Your order #${shortId} was ${status}. If a payment was made, your refund is being processed.`,
            `/orders/${orderId}`,
            { orderId }
          );
        }
      }
    } catch (notifErr) {
      console.error("[API Order Status PATCH] Notification dispatch error:", notifErr);
    }

    return NextResponse.json(
      { data: { success: true } },
      { status: 200, headers: { "X-Request-ID": requestId } }
    );
  } catch (error: any) {
    if (error instanceof ValidationError) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: error.message } },
        { status: 400, headers: { "X-Request-ID": requestId } }
      );
    }
    if (error instanceof NotFoundError) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: error.message } },
        { status: 404, headers: { "X-Request-ID": requestId } }
      );
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: error.message } },
        { status: 403, headers: { "X-Request-ID": requestId } }
      );
    }

    console.error("[API Order Status PATCH] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: error.message || "Failed to update order status." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
