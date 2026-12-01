import { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "../supabase/database.types";
import { OrderRepository, OrderFilterOptions } from "@/domain/orders/repositories/order-repository";
import { Order, OrderStatus } from "@/domain/orders/entities/order";

export class SupabaseOrderRepository implements OrderRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  private mapToDomain(dbOrder: any, dbItems: any[] = []): Order {
    const addresses = dbOrder.addresses;
    const shippingAddress = addresses ? (
      Array.isArray(addresses) ? (
        addresses[0] ? {
          label: addresses[0].label,
          line1: addresses[0].line1,
          line2: addresses[0].line2,
          city: addresses[0].city,
          state: addresses[0].state,
          pincode: addresses[0].pincode,
        } : null
      ) : {
        label: addresses.label,
        line1: addresses.line1,
        line2: addresses.line2,
        city: addresses.city,
        state: addresses.state,
        pincode: addresses.pincode,
      }
    ) : null;

    const profiles = dbOrder.profiles;
    const buyerProfile = profiles ? (
      Array.isArray(profiles) ? (
        profiles[0] ? {
          fullName: profiles[0].full_name || "Customer",
          email: profiles[0].email || "",
          phone: profiles[0].phone || null,
        } : null
      ) : {
        fullName: profiles.full_name || "Customer",
        email: profiles.email || "",
        phone: profiles.phone || null,
      }
    ) : null;

    let trackingUrl: string | null = null;
    let trackingId: string | null = null;

    if (dbOrder.tracking_url) {
      if (dbOrder.tracking_url.includes("||")) {
        const [url, id] = dbOrder.tracking_url.split("||");
        trackingUrl = url || null;
        trackingId = id || null;
      } else if (
        dbOrder.tracking_url.startsWith("http://") ||
        dbOrder.tracking_url.startsWith("https://") ||
        dbOrder.tracking_url.includes(".")
      ) {
        trackingUrl = dbOrder.tracking_url;
        trackingId = null;
      } else {
        trackingId = dbOrder.tracking_url;
        trackingUrl = null;
      }
    }

    return {
      id: dbOrder.id,
      buyerId: dbOrder.buyer_id,
      sellerId: dbOrder.seller_id,
      status: dbOrder.status as OrderStatus,
      totalPrice: parseFloat(dbOrder.total_price),
      shippingCost: parseFloat(dbOrder.shipping_cost),
      giftWrapCost: parseFloat(dbOrder.gift_wrap_cost),
      platformFee: parseFloat(dbOrder.platform_fee),
      giftMessage: dbOrder.gift_message,
      noteToSeller: dbOrder.note_to_seller,
      addressId: dbOrder.address_id,
      checkoutSessionId: dbOrder.checkout_session_id,
      trackingUrl,
      trackingId,
      estimatedDeliveryDate: dbOrder.estimated_delivery_date
        ? new Date(dbOrder.estimated_delivery_date)
        : null,
      cancelledAt: dbOrder.cancelled_at ? new Date(dbOrder.cancelled_at) : null,
      cancellationReason: dbOrder.cancellation_reason,
      createdAt: new Date(dbOrder.created_at),
      updatedAt: new Date(dbOrder.updated_at),
      shippingAddress,
      buyerProfile,
      items: dbItems.map((item) => {
        const products = item.products;
        const productTitle = products ? (
          Array.isArray(products) ? products[0]?.title : products.title
        ) : null;
        const productThumbnailUrl = products ? (
          Array.isArray(products) ? products[0]?.thumbnail_url : products.thumbnail_url
        ) : null;

        const variants = item.product_variants;
        const variantName = variants ? (
          Array.isArray(variants) ? variants[0]?.variant_name : variants.variant_name
        ) : null;

        return {
          id: item.id,
          orderId: item.order_id,
          productId: item.product_id,
          variantId: item.variant_id,
          quantity: item.quantity,
          unitPrice: parseFloat(item.unit_price),
          personalisationDetails: item.personalisation_details,
          createdAt: new Date(item.created_at),
          productTitle: productTitle || `Product ${item.product_id}`,
          productThumbnailUrl,
          variantName,
        };
      }),
    };
  }

  async createOrder(
    order: {
      buyerId: string;
      sellerId: string;
      totalPrice: number;
      shippingCost: number;
      giftWrapCost: number;
      platformFee: number;
      giftMessage: string | null;
      noteToSeller: string | null;
      addressId: string | null;
      checkoutSessionId: string | null;
    },
    items: {
      productId: string;
      variantId: string | null;
      quantity: number;
      unitPrice: number;
      personalisationDetails: string | null;
    }[]
  ): Promise<Order> {
    // 1. Insert order
    const { data: dbOrder, error: orderError } = await this.supabase
      .from("orders")
      .insert({
        buyer_id: order.buyerId,
        seller_id: order.sellerId,
        total_price: order.totalPrice,
        shipping_cost: order.shippingCost,
        gift_wrap_cost: order.giftWrapCost,
        platform_fee: order.platformFee,
        gift_message: order.giftMessage,
        note_to_seller: order.noteToSeller,
        address_id: order.addressId,
        checkout_session_id: order.checkoutSessionId,
        status: "paid", // Direct orders start as paid since checkout completion mocks payment capture
      })
      .select()
      .single();

    if (orderError) {
      throw new Error(`Failed to create order: ${orderError.message}`);
    }

    // 2. Insert items
    const itemsToInsert = items.map((item) => ({
      order_id: dbOrder.id,
      product_id: item.productId,
      variant_id: item.variantId,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      personalisation_details: item.personalisationDetails,
    }));

    const { data: dbItems, error: itemsError } = await this.supabase
      .from("order_items")
      .insert(itemsToInsert)
      .select();

    if (itemsError) {
      // rollback order to simulate atomic transaction
      await this.supabase.from("orders").delete().eq("id", dbOrder.id);
      throw new Error(`Failed to create order items: ${itemsError.message}`);
    }

    // 3. Log initial status
    await this.supabase.from("order_status_logs").insert({
      order_id: dbOrder.id,
      user_id: order.buyerId,
      old_status: null,
      new_status: "paid",
    });

    const fullyPopulatedOrder = await this.getOrderById(dbOrder.id);
    if (!fullyPopulatedOrder) {
      return this.mapToDomain(dbOrder, dbItems || []);
    }
    return fullyPopulatedOrder;
  }

  async getOrderById(orderId: string): Promise<Order | null> {
    const { data: dbOrder, error: orderError } = await this.supabase
      .from("orders")
      .select("*, addresses(*), profiles:buyer_id(full_name, email, phone)")
      .eq("id", orderId)
      .single();

    if (orderError || !dbOrder) return null;

    const { data: dbItems, error: itemsError } = await this.supabase
      .from("order_items")
      .select("*, products(title, thumbnail_url), product_variants(variant_name)")
      .eq("order_id", orderId);

    if (itemsError) {
      throw new Error(`Failed to fetch order items: ${itemsError.message}`);
    }

    return this.mapToDomain(dbOrder, dbItems || []);
  }

  async getOrdersForBuyer(buyerId: string, options?: OrderFilterOptions): Promise<Order[]> {
    let query = this.supabase
      .from("orders")
      .select("*, addresses(*), profiles:buyer_id(full_name, email, phone), order_items(*, products(title, thumbnail_url), product_variants(variant_name))")
      .eq("buyer_id", buyerId);

    if (options?.status) {
      query = query.eq("status", options.status);
    }

    if (options?.cursor) {
      const { data: cursorOrder } = await this.supabase
        .from("orders")
        .select("created_at")
        .eq("id", options.cursor)
        .single();

      if (cursorOrder) {
        if (options.sort === "oldest") {
          query = query.gt("created_at", cursorOrder.created_at);
        } else {
          query = query.lt("created_at", cursorOrder.created_at);
        }
      }
    }

    const ascending = options?.sort === "oldest";
    query = query.order("created_at", { ascending });

    if (options?.limit) {
      query = query.limit(options.limit);
    } else {
      query = query.limit(10);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Failed to fetch orders: ${error.message}`);
    }

    return (data || []).map((order) => this.mapToDomain(order, order.order_items || []));
  }

  async getOrdersForSeller(sellerId: string, options?: OrderFilterOptions): Promise<Order[]> {
    let query = this.supabase
      .from("orders")
      .select("*, addresses(*), profiles:buyer_id(full_name, email, phone), order_items(*, products(title, thumbnail_url), product_variants(variant_name))")
      .eq("seller_id", sellerId);

    if (options?.status) {
      query = query.eq("status", options.status);
    }

    if (options?.cursor) {
      const { data: cursorOrder } = await this.supabase
        .from("orders")
        .select("created_at")
        .eq("id", options.cursor)
        .single();

      if (cursorOrder) {
        if (options.sort === "oldest") {
          query = query.gt("created_at", cursorOrder.created_at);
        } else {
          query = query.lt("created_at", cursorOrder.created_at);
        }
      }
    }

    const ascending = options?.sort === "oldest";
    query = query.order("created_at", { ascending });

    if (options?.limit) {
      query = query.limit(options.limit);
    } else {
      query = query.limit(15);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Failed to fetch seller orders: ${error.message}`);
    }

    return (data || []).map((order) => this.mapToDomain(order, order.order_items || []));
  }

  async updateOrderStatus(
    orderId: string,
    status: OrderStatus,
    userId: string,
    previousStatus: OrderStatus | null,
    trackingUrl?: string | null,
    estimatedDeliveryDate?: Date | null,
    trackingId?: string | null
  ): Promise<void> {
    const updateData: any = {
      status,
      updated_at: new Date().toISOString(),
    };

    if (trackingUrl !== undefined || trackingId !== undefined) {
      const finalUrl = trackingUrl ?? null;
      const finalId = trackingId ?? null;

      if (finalUrl || finalId) {
        if (finalUrl && finalId) {
          updateData.tracking_url = `${finalUrl}||${finalId}`;
        } else if (finalId) {
          updateData.tracking_url = `||${finalId}`;
        } else {
          updateData.tracking_url = finalUrl;
        }
      } else {
        updateData.tracking_url = null;
      }
    }
    if (estimatedDeliveryDate !== undefined) {
      updateData.estimated_delivery_date = estimatedDeliveryDate
        ? estimatedDeliveryDate.toISOString()
        : null;
    }

    const { error: updateError } = await this.supabase
      .from("orders")
      .update(updateData)
      .eq("id", orderId);

    if (updateError) {
      throw new Error(`Failed to update status: ${updateError.message}`);
    }

    // Log status log entry
    await this.supabase.from("order_status_logs").insert({
      order_id: orderId,
      user_id: userId,
      old_status: previousStatus,
      new_status: status,
    });
  }

  async cancelOrder(orderId: string, reason: string, cancelledAt: Date): Promise<void> {
    const { error } = await this.supabase
      .from("orders")
      .update({
        status: "cancelled",
        cancelled_at: cancelledAt.toISOString(),
        cancellation_reason: reason,
        updated_at: new Date().toISOString(),
      })
      .eq("id", orderId);

    if (error) {
      throw new Error(`Failed to cancel order: ${error.message}`);
    }
  }

  async isSessionProcessed(sessionId: string): Promise<boolean> {
    const { count, error } = await this.supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("checkout_session_id", sessionId);

    if (error) return false;
    return (count || 0) > 0;
  }

  async getOrdersBySessionId(sessionId: string): Promise<Order[]> {
    const { data: dbOrders, error } = await this.supabase
      .from("orders")
      .select("*, addresses(*), order_items(*, products(title, thumbnail_url), product_variants(variant_name))")
      .eq("checkout_session_id", sessionId);

    if (error || !dbOrders) return [];
    return dbOrders.map((order) => this.mapToDomain(order, order.order_items || []));
  }

  async getDeliveredOrdersOlderThan(days: number): Promise<Order[]> {
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await this.supabase
      .from("orders")
      .select("*, addresses(*), order_items(*, products(title, thumbnail_url), product_variants(variant_name))")
      .eq("status", "delivered")
      .lt("updated_at", cutoff);

    if (error) {
      throw new Error(`Failed to query older delivered orders: ${error.message}`);
    }

    return (data || []).map((order) => this.mapToDomain(order, order.order_items || []));
  }

  async getExpiredUnpaidCustomOrders(hours: number): Promise<Order[]> {
    const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
    const { data, error } = await this.supabase
      .from("orders")
      .select("*, addresses(*), order_items(*, products(title, thumbnail_url), product_variants(variant_name))")
      .eq("status", "accepted")
      .lt("updated_at", cutoff);

    if (error) {
      throw new Error(`Failed to query expired accepted orders: ${error.message}`);
    }

    return (data || []).map((order) => this.mapToDomain(order, order.order_items || []));
  }
}
