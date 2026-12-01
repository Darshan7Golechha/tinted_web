import { SupabaseClient } from "@supabase/supabase-js";
import { CartRepository } from "@/domain/cart/repositories/cart-repository";
import { ProductRepository } from "@/domain/products/repositories/product-repository";
import { CartSummary, CartItemWithProduct, SellerGroup } from "@/domain/cart/entities/cart-item";

export class GetCart {
  constructor(
    private readonly cartRepository: CartRepository,
    private readonly productRepository: ProductRepository,
    private readonly supabase: SupabaseClient
  ) {}

  async execute(buyerId: string): Promise<CartSummary> {
    // 1. Fetch raw cart items
    const rawItems = await this.cartRepository.getCart(buyerId);

    if (rawItems.length === 0) {
      return {
        items: [],
        totalItems: 0,
        totalAmount: 0,
        sellerGroups: [],
      };
    }

    // 2. Fetch products and check availability
    const itemsWithProducts: CartItemWithProduct[] = [];
    const uniqueSellerIds = new Set<string>();

    for (const item of rawItems) {
      const product = await this.productRepository.getProductById(item.productId);

      let isAvailable = true;
      let unavailableReason: string | undefined;

      if (!product || product.is_archived) {
        isAvailable = false;
        unavailableReason = "Product no longer exists.";
      } else if (!product.is_published) {
        isAvailable = false;
        unavailableReason = "Product is currently unavailable.";
      } else {
        uniqueSellerIds.add(product.seller_id);

        // Check variant availability
        if (product.variants && product.variants.length > 0) {
          if (!item.variantId) {
            isAvailable = false;
            unavailableReason = "Please select a product variant.";
          } else {
            const variant = product.variants.find((v) => v.id === item.variantId);
            if (!variant) {
              isAvailable = false;
              unavailableReason = "Selected variant is invalid.";
            } else if (variant.stock_status === "out_of_stock") {
              isAvailable = false;
              unavailableReason = "Selected variant is out of stock.";
            }
          }
        } else if (item.variantId) {
          isAvailable = false;
          unavailableReason = "Selected variant is invalid.";
        }
      }

      itemsWithProducts.push({
        ...item,
        product,
        isAvailable,
        unavailableReason,
      });
    }

    // 3. Fetch Seller Storefront details
    const sellerMap = new Map<string, { store_name: string; store_slug: string }>();
    if (uniqueSellerIds.size > 0) {
      const { data: stores, error } = await this.supabase
        .from("seller_profiles")
        .select("id, store_name, store_slug")
        .in("id", Array.from(uniqueSellerIds));

      if (!error && stores) {
        stores.forEach((store) => {
          sellerMap.set(store.id, {
            store_name: store.store_name,
            store_slug: store.store_slug || "",
          });
        });
      }
    }

    // 4. Group items by Seller and calculate pricing
    const groupsMap = new Map<string, CartItemWithProduct[]>();
    let totalItems = 0;
    let totalAmount = 0;

    itemsWithProducts.forEach((item) => {
      if (item.isAvailable && item.product && item.product.seller_id) {
        const sellerId = item.product.seller_id;
        if (!groupsMap.has(sellerId)) {
          groupsMap.set(sellerId, []);
        }
        groupsMap.get(sellerId)!.push(item);
        totalItems += item.quantity;
      }
    });

    const sellerGroups: SellerGroup[] = [];

    groupsMap.forEach((items, sellerId) => {
      const storeInfo = sellerMap.get(sellerId) || {
        store_name: "Unknown Store",
        store_slug: "",
      };

      let subtotal = 0;
      let shippingCost = 0;
      let giftWrapCost = 0;
      let giftWrapAvailable = false;

      items.forEach((item) => {
        if (!item.product) return;

        const variant = item.product.variants?.find((v) => v.id === item.variantId);
        const itemPrice =
          (item.product.discounted_price ?? item.product.price) +
          (variant?.price_modifier ?? 0);

        subtotal += itemPrice * item.quantity;

        // Shipping cost: Max shipping cost among products in the group
        const itemShipping = Number(item.product.shipping_cost || 0);
        if (itemShipping > shippingCost) {
          shippingCost = itemShipping;
        }

        if (item.product.gift_wrap_available) {
          giftWrapAvailable = true;
        }
      });

      const total = subtotal + shippingCost + giftWrapCost;
      totalAmount += total;

      sellerGroups.push({
        sellerId,
        storeName: storeInfo.store_name,
        storeSlug: storeInfo.store_slug,
        items,
        subtotal,
        shippingCost,
        giftWrapCost,
        total,
        giftWrapAvailable,
      });
    });

    return {
      items: itemsWithProducts,
      totalItems,
      totalAmount,
      sellerGroups,
    };
  }
}
