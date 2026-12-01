import { OrderRepository } from "@/domain/orders/repositories/order-repository";
import { CheckoutSessionRepository } from "@/domain/cart/repositories/checkout-session-repository";
import { CartRepository } from "@/domain/cart/repositories/cart-repository";
import { Order } from "@/domain/orders/entities/order";
import { ValidationError, NotFoundError } from "@/domain/shared/errors";
import { Money } from "@/domain/shared/value-objects/money";

export interface PlaceOrderInput {
  checkoutSessionId: string;
  buyerId: string;
}

export class PlaceOrder {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly checkoutSessionRepository: CheckoutSessionRepository,
    private readonly cartRepository: CartRepository
  ) {}

  async execute(input: PlaceOrderInput): Promise<Order[]> {
    const { checkoutSessionId, buyerId } = input;

    // 1. Check if checkout session has already been processed (Idempotency)
    const isProcessed = await this.orderRepository.isSessionProcessed(checkoutSessionId);
    if (isProcessed) {
      // Return existing orders created for this session gracefully (for webhooks & client retries)
      const existingOrders = await this.orderRepository.getOrdersBySessionId(checkoutSessionId);
      if (existingOrders.length > 0) {
        await this.cartRepository.clearCart(buyerId);
        return existingOrders;
      }
    }

    // 2. Fetch and validate checkout session
    const session = await this.checkoutSessionRepository.getSession(checkoutSessionId);
    if (!session) {
      throw new NotFoundError("Checkout session not found.");
    }

    if (session.buyerId !== buyerId) {
      throw new ValidationError("Unauthorized checkout session.");
    }

    if (new Date() > session.expiresAt) {
      throw new ValidationError("Checkout session has expired.");
    }

    const snapshot = session.cartSnapshot;
    if (!snapshot || !snapshot.sellerGroups || snapshot.sellerGroups.length === 0) {
      throw new ValidationError("Invalid checkout session cart snapshot.");
    }

    const createdOrders: Order[] = [];

    // 3. Process each seller group atomically
    for (const group of snapshot.sellerGroups) {
      const subtotalMoney = Money.fromINR(Number(group.subtotal));
      // Platform fee: 1% of subtotal
      const platformFee = subtotalMoney.platformFee().inr;

      const orderData = {
        buyerId,
        sellerId: group.sellerId,
        totalPrice: group.total,
        shippingCost: group.shippingCost,
        giftWrapCost: group.giftWrapCost,
        platformFee,
        giftMessage: group.giftOptions?.giftMessage || null,
        noteToSeller: group.giftOptions?.noteToSeller || null,
        addressId: session.addressId,
        checkoutSessionId: session.id,
      };

      const orderItems = group.items.map((item: any) => ({
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
        unitPrice: item.price,
        personalisationDetails: null, // Initial direct orders do not store personalisation detail
      }));

      const order = await this.orderRepository.createOrder(orderData, orderItems);
      createdOrders.push(order);

      // Stub: Notify seller (in-app + email + push)
      console.log(
        `[Stub Notification] Notify Seller (${group.sellerId}): New Order placed! Order ID: ${order.id}`
      );
    }

    // 4. Clear buyer's cart
    await this.cartRepository.clearCart(buyerId);

    // Stub: Send confirmation email to buyer
    console.log(
      `[Stub Notification] Send Confirmation Email to Buyer (${buyerId}) for Checkout Session: ${checkoutSessionId}`
    );

    return createdOrders;
  }
}
