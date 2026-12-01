import { describe, it, expect, vi, beforeEach } from "vitest";
import { ProceedToCheckout } from "./ProceedToCheckout";
import { CartRepository } from "@/domain/cart/repositories/cart-repository";
import { ProductRepository } from "@/domain/products/repositories/product-repository";
import { AddressRepository } from "@/domain/cart/repositories/address-repository";
import { CheckoutSessionRepository } from "@/domain/cart/repositories/checkout-session-repository";
import { ValidationError } from "@/domain/shared/errors";
import { SupabaseClient } from "@supabase/supabase-js";
import { Product } from "@/domain/products/entities/product";
import { Address } from "@/domain/cart/entities/address";
import { CartItem } from "@/domain/cart/entities/cart-item";

describe("ProceedToCheckout UseCase", () => {
  let useCase: ProceedToCheckout;
  let mockCartRepo: CartRepository;
  let mockProductRepo: ProductRepository;
  let mockAddressRepo: AddressRepository;
  let mockSessionRepo: CheckoutSessionRepository;
  let mockSupabase: any;

  const mockProduct: Product = {
    id: "product-1",
    seller_id: "seller-1",
    title: "Handmade Scarf",
    description: "Handcrafted wool scarf.",
    price: 1000,
    discounted_price: 900,
    product_type: "direct",
    category: "Apparel",
    occasion_tags: [],
    video_url: null,
    thumbnail_url: null,
    delivery_estimate: null,
    shipping_cost: 100,
    moq: 1,
    gift_wrap_available: true,
    gift_wrap_price: 50,
    personalisation_instructions: null,
    accepts_branding: false,
    is_published: true,
    is_archived: false,
    created_at: new Date(),
    updated_at: new Date(),
    variants: [],
  };

  const mockAddress: Address = {
    id: "addr-1",
    userId: "buyer-1",
    label: "Home",
    line1: "123 Main St",
    line2: null,
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400001",
    isDefault: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockCartItem: CartItem = {
    id: "item-1",
    buyerId: "buyer-1",
    productId: "product-1",
    variantId: null,
    quantity: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    mockCartRepo = {
      getCart: vi.fn().mockResolvedValue([mockCartItem]),
      addToCart: vi.fn(),
      updateQuantity: vi.fn(),
      removeFromCart: vi.fn(),
      clearCart: vi.fn(),
    };
    mockProductRepo = {
      createProduct: vi.fn(),
      updateProduct: vi.fn(),
      searchProducts: vi.fn(),
      getProductsBySeller: vi.fn(),
      getProductById: vi.fn().mockResolvedValue(mockProduct),
      setPublishStatus: vi.fn(),
      archiveProduct: vi.fn(),
      deleteProduct: vi.fn(),
    };
    mockAddressRepo = {
      getAddresses: vi.fn(),
      getAddressById: vi.fn().mockResolvedValue(mockAddress),
      createAddress: vi.fn(),
      updateAddress: vi.fn(),
      deleteAddress: vi.fn(),
      hasActiveOrders: vi.fn(),
    };
    mockSessionRepo = {
      createSession: vi.fn(),
      getSession: vi.fn(),
    };
    mockSupabase = {
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          in: vi.fn().mockResolvedValue({
            data: [{ id: "seller-1", store_name: "Artisan Store", store_slug: "artisan-store" }],
            error: null,
          }),
        }),
      }),
    };

    useCase = new ProceedToCheckout(
      mockCartRepo,
      mockProductRepo,
      mockAddressRepo,
      mockSessionRepo,
      mockSupabase as unknown as SupabaseClient
    );
  });

  it("should throw ValidationError if cart is empty", async () => {
    vi.mocked(mockCartRepo.getCart).mockResolvedValue([]);

    await expect(
      useCase.execute({
        buyerId: "buyer-1",
        addressId: "addr-1",
        giftOptions: null,
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should successfully proceed to checkout and calculate totals", async () => {
    const giftOptions = {
      "seller-1": {
        giftMessage: "Happy Birthday!",
        giftWrapping: true,
        noteToSeller: "Please wrap nicely.",
      },
    };

    vi.mocked(mockSessionRepo.createSession).mockResolvedValue({
      id: "session-1",
      buyerId: "buyer-1",
      cartSnapshot: {} as unknown as import("@/domain/cart/entities/checkout-session").CheckoutSnapshot,
      totalAmount: 1050, // 900 subtotal + 100 shipping + 50 wrapping
      addressId: "addr-1",
      giftOptions,
      expiresAt: new Date(),
      createdAt: new Date(),
    });

    const result = await useCase.execute({
      buyerId: "buyer-1",
      addressId: "addr-1",
      giftOptions,
    });

    expect(result.id).toBe("session-1");
    // Verify parameters used in session creation
    expect(mockSessionRepo.createSession).toHaveBeenCalledWith(
      "buyer-1",
      expect.objectContaining({
        totalAmount: 1050, // 900 subtotal + 100 shipping + 50 wrapping
        platformFee: 9, // 1% of 900 subtotal
      }),
      1050,
      "addr-1",
      giftOptions,
      expect.any(Date)
    );
  });
});
