import { describe, it, expect, vi, beforeEach } from "vitest";
import { MoveToCart } from "./MoveToCart";
import { WishlistRepository } from "@/domain/wishlist/repositories/WishlistRepository";
import { ProductRepository } from "@/domain/products/repositories/product-repository";
import { CartRepository } from "@/domain/cart/repositories/cart-repository";
import { ValidationError, NotFoundError } from "@/domain/shared/errors";
import { Wishlist } from "@/domain/wishlist/entities/Wishlist";
import { Product } from "@/domain/products/entities/product";

describe("MoveToCart UseCase", () => {
  let useCase: MoveToCart;
  let mockWishlistRepo: WishlistRepository;
  let mockProductRepo: ProductRepository;
  let mockCartRepo: CartRepository;

  const mockWishlist: Wishlist = {
    id: "wishlist-1",
    buyerId: "buyer-1",
    name: "Saved Items",
    isPublic: false,
    shareToken: null,
    createdAt: new Date(),
  };

  const mockProduct: Product = {
    id: "product-1",
    seller_id: "seller-1",
    title: "Artisan Vase",
    description: "Handmade ceramic vase",
    price: 1500,
    discounted_price: null,
    product_type: "direct",
    category: "Home Decor",
    occasion_tags: [],
    video_url: null,
    thumbnail_url: null,
    delivery_estimate: "3-5 days",
    shipping_cost: 100,
    moq: 1,
    gift_wrap_available: false,
    gift_wrap_price: 0,
    personalisation_instructions: null,
    accepts_branding: false,
    is_published: true,
    is_archived: false,
    created_at: new Date(),
    updated_at: new Date(),
    variants: [],
    images: [],
  };

  beforeEach(() => {
    mockWishlistRepo = {
      getWishlists: vi.fn(),
      getWishlistById: vi.fn(),
      getWishlistByShareToken: vi.fn(),
      createWishlist: vi.fn(),
      updateWishlist: vi.fn(),
      deleteWishlist: vi.fn(),
      addItem: vi.fn(),
      removeItem: vi.fn(),
      getWishlistItems: vi.fn(),
      getWishlistItemsCount: vi.fn(),
    };
    mockProductRepo = {
      createProduct: vi.fn(),
      updateProduct: vi.fn(),
      searchProducts: vi.fn(),
      getProductsBySeller: vi.fn(),
      getProductById: vi.fn(),
      setPublishStatus: vi.fn(),
      archiveProduct: vi.fn(),
      deleteProduct: vi.fn(),
    };
    mockCartRepo = {
      getCart: vi.fn(),
      addToCart: vi.fn(),
      updateQuantity: vi.fn(),
      removeFromCart: vi.fn(),
      clearCart: vi.fn(),
    };

    useCase = new MoveToCart(mockWishlistRepo, mockProductRepo, mockCartRepo);
  });

  it("should move item to cart successfully", async () => {
    vi.mocked(mockWishlistRepo.getWishlistById).mockResolvedValue(mockWishlist);
    vi.mocked(mockProductRepo.getProductById).mockResolvedValue(mockProduct);
    vi.mocked(mockCartRepo.addToCart).mockResolvedValue({} as unknown as import("@/domain/cart/entities/cart-item").CartItem);
    vi.mocked(mockWishlistRepo.removeItem).mockResolvedValue(undefined);

    await useCase.execute({
      wishlistId: "wishlist-1",
      productId: "product-1",
      buyerId: "buyer-1",
    });

    expect(mockCartRepo.addToCart).toHaveBeenCalledWith("buyer-1", "product-1", null, 1);
    expect(mockWishlistRepo.removeItem).toHaveBeenCalledWith("wishlist-1", "product-1");
  });

  it("should throw ValidationError if product is not published", async () => {
    vi.mocked(mockWishlistRepo.getWishlistById).mockResolvedValue(mockWishlist);
    vi.mocked(mockProductRepo.getProductById).mockResolvedValue({
      ...mockProduct,
      is_published: false,
    });

    await expect(
      useCase.execute({
        wishlistId: "wishlist-1",
        productId: "product-1",
        buyerId: "buyer-1",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should throw ValidationError if all variants of product are out of stock", async () => {
    vi.mocked(mockWishlistRepo.getWishlistById).mockResolvedValue(mockWishlist);
    vi.mocked(mockProductRepo.getProductById).mockResolvedValue({
      ...mockProduct,
      variants: [
        {
          id: "var-1",
          product_id: "product-1",
          variant_type: "size",
          variant_name: "Large",
          price_modifier: 0,
          stock_status: "out_of_stock",
          sort_order: 1,
        },
      ],
    });

    await expect(
      useCase.execute({
        wishlistId: "wishlist-1",
        productId: "product-1",
        buyerId: "buyer-1",
      })
    ).rejects.toThrow(ValidationError);
  });
});
