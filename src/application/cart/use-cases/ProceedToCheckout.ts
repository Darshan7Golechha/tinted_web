import { CartRepository } from "@/domain/cart/repositories/cart-repository";
import { ProductRepository } from "@/domain/products/repositories/product-repository";
import { AddressRepository } from "@/domain/cart/repositories/address-repository";
import { CheckoutSessionRepository } from "@/domain/cart/repositories/checkout-session-repository";
import { GetCart } from "./GetCart";
import { CheckoutSession, GiftOptions, CheckoutSnapshot } from "@/domain/cart/entities/checkout-session";
import { ValidationError } from "@/domain/shared/errors";
import { Money } from "@/domain/shared/value-objects/money";
import { SupabaseClient } from "@supabase/supabase-js";

export interface ProceedToCheckoutInput {
  buyerId: string;
  addressId: string;
  giftOptions: Record<string, GiftOptions> | null; // Map of sellerId -> GiftOptions
}

export class ProceedToCheckout {
  constructor(
    private readonly cartRepository: CartRepository,
    private readonly productRepository: ProductRepository,
    private readonly addressRepository: AddressRepository,
    private readonly checkoutSessionRepository: CheckoutSessionRepository,
    private readonly supabase: SupabaseClient
  ) {}

  async execute(input: ProceedToCheckoutInput): Promise<CheckoutSession> {
    const { buyerId, addressId, giftOptions } = input;

    // 1. Fetch Cart and validate items
    const getCartUseCase = new GetCart(this.cartRepository, this.productRepository, this.supabase);
    const cart = await getCartUseCase.execute(buyerId);

    if (cart.items.length === 0) {
      throw new ValidationError("Your cart is empty.");
    }

    const hasStaleItems = cart.items.some((item) => !item.isAvailable);
    if (hasStaleItems) {
      throw new ValidationError("Some items in your cart are no longer available. Please review your cart.");
    }

    // 2. Validate Address
    const address = await this.addressRepository.getAddressById(buyerId, addressId);
    if (!address) {
      throw new ValidationError("Invalid shipping address selected.");
    }

    // 3. Compute detailed price breakdown per seller group & snap prices
    const sellerGroupsCheckout: any[] = [];
    let grandTotal = 0;
    let totalPlatformFee = 0;

    cart.sellerGroups.forEach((group) => {
      const options: GiftOptions = giftOptions?.[group.sellerId] || {
        giftMessage: null,
        giftWrapping: false,
        noteToSeller: null,
      };

      // Validate message sizes
      if (options.giftMessage && options.giftMessage.length > 200) {
        throw new ValidationError("Gift message cannot exceed 200 characters.");
      }
      if (options.noteToSeller && options.noteToSeller.length > 300) {
        throw new ValidationError("Note to seller cannot exceed 300 characters.");
      }

      // Calculate gift wrapping cost if enabled
      let giftWrapCost = 0;
      if (options.giftWrapping && group.giftWrapAvailable) {
        group.items.forEach((item) => {
          if (item.product?.gift_wrap_available) {
            giftWrapCost += Number(item.product.gift_wrap_price || 0) * item.quantity;
          }
        });
      }

      const subtotal = group.subtotal;
      const shippingCost = group.shippingCost;
      const groupTotal = subtotal + shippingCost + giftWrapCost;

      grandTotal += groupTotal;

      // Platform commission: 1% of subtotal
      const groupPlatformFeeMoney = Money.fromINR(subtotal).platformFee();
      totalPlatformFee += groupPlatformFeeMoney.inr;

      sellerGroupsCheckout.push({
        sellerId: group.sellerId,
        storeName: group.storeName,
        storeSlug: group.storeSlug,
        items: group.items.map((item) => {
          const variant = item.product?.variants?.find((v) => v.id === item.variantId);
          const price =
            (item.product!.discounted_price ?? item.product!.price) +
            (variant?.price_modifier ?? 0);
          return {
            productId: item.productId,
            variantId: item.variantId,
            title: item.product!.title,
            quantity: item.quantity,
            price,
          };
        }),
        subtotal,
        shippingCost,
        giftWrapCost,
        total: groupTotal,
        giftOptions: options,
      });
    });

    const cartSnapshot: CheckoutSnapshot = {
      sellerGroups: sellerGroupsCheckout,
      totalAmount: Money.fromINR(grandTotal).inr,
      platformFee: Money.fromINR(totalPlatformFee).inr,
    };

    // 4. Set Session expiration: 30 minutes from now
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    // 5. Persist Session
    return await this.checkoutSessionRepository.createSession(
      buyerId,
      cartSnapshot,
      grandTotal,
      addressId,
      giftOptions,
      expiresAt
    );
  }
}
