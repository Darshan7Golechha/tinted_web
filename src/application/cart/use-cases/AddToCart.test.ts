import { describe, it, expect, vi, beforeEach } from "vitest";
import { AddToCart } from "./AddToCart";
import { CartRepository } from "@/domain/cart/repositories/cart-repository";
import { ProductRepository } from "@/domain/products/repositories/product-repository";
import { ValidationError, ForbiddenError, NotFoundError } from "@/domain/shared/errors";
import { Product } from "@/domain/products/entities/product";

describe("AddToCart UseCase", () => {
  let useCase: AddToCart;
  let mockCartRepo: CartRepository;
  let mockProductRepo: ProductRepository;

  const mockProduct: Product = {
    id: "product-1",
    seller_id: "seller-1",
    title: "Handmade Mug",
    description: "Beautiful handcrafted ceramic mug.",
    price: 499,
    discounted_price: null,
    product_type: "direct",
    category: "Home Decor",
    occasion_tags: [],
    video_url: null,
    thumbnail_url: null,
    delivery_estimate: null,
    shipping_cost: 50,
    moq: 2,
    gift_wrap_available: false,
    gift_wrap_price: null,
    personalisation_instructions: null,
    accepts_branding: false,
    is_published: true,
    is_archived: false,
    created_at: new Date(),
    updated_at: new Date(),
    variants: [],
  };

  beforeEach(() => {
    mockCartRepo = {
      getCart: vi.fn(),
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
      getProductById: vi.fn(),
      setPublishStatus: vi.fn(),
      archiveProduct: vi.fn(),
      deleteProduct: vi.fn(),
    };
    useCase = new AddToCart(mockCartRepo, mockProductRepo);
  });

  it("should block sellers from adding items to cart", async () => {
    await expect(
      useCase.execute("user-1", "seller", "product-1", null, 1)
    ).rejects.toThrow(ForbiddenError);
  });

  it("should throw ValidationError if quantity is below MOQ", async () => {
    vi.mocked(mockProductRepo.getProductById).mockResolvedValue(mockProduct);

    await expect(
      useCase.execute("user-1", "buyer", "product-1", null, 1)
    ).rejects.toThrow(ValidationError);
  });

  it("should throw ValidationError if product is unpublished", async () => {
    const unpublishedProduct = { ...mockProduct, is_published: false };
    vi.mocked(mockProductRepo.getProductById).mockResolvedValue(unpublishedProduct);

    await expect(
      useCase.execute("user-1", "buyer", "product-1", null, 2)
    ).rejects.toThrow(ValidationError);
  });

  it("should throw ValidationError if product is made_to_order", async () => {
    const mtoProduct = { ...mockProduct, product_type: "made_to_order" as const };
    vi.mocked(mockProductRepo.getProductById).mockResolvedValue(mtoProduct);

    await expect(
      useCase.execute("user-1", "buyer", "product-1", null, 2)
    ).rejects.toThrow(ValidationError);
  });

  it("should successfully add item if validations pass", async () => {
    vi.mocked(mockProductRepo.getProductById).mockResolvedValue(mockProduct);
    const expectedCartItem = {
      id: "cart-item-1",
      buyerId: "user-1",
      productId: "product-1",
      variantId: null,
      quantity: 2,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    vi.mocked(mockCartRepo.addToCart).mockResolvedValue(expectedCartItem);

    const result = await useCase.execute("user-1", "buyer", "product-1", null, 2);

    expect(result).toEqual(expectedCartItem);
    expect(mockCartRepo.addToCart).toHaveBeenCalledWith("user-1", "product-1", null, 2);
  });
});
