import { describe, it, expect, vi, beforeEach } from "vitest";
import { AddToWishlist } from "./AddToWishlist";
import { WishlistRepository } from "@/domain/wishlist/repositories/WishlistRepository";
import { ValidationError, ConflictError, NotFoundError } from "@/domain/shared/errors";
import { Wishlist } from "@/domain/wishlist/entities/Wishlist";
import { WishlistItem } from "@/domain/wishlist/entities/WishlistItem";

describe("AddToWishlist UseCase", () => {
  let useCase: AddToWishlist;
  let mockRepo: WishlistRepository;

  const mockWishlist: Wishlist = {
    id: "wishlist-1",
    buyerId: "buyer-1",
    name: "Saved Items",
    isPublic: false,
    shareToken: null,
    createdAt: new Date(),
  };

  const mockItem: WishlistItem = {
    id: "item-1",
    wishlistId: "wishlist-1",
    productId: "product-1",
    createdAt: new Date(),
  };

  beforeEach(() => {
    mockRepo = {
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
    useCase = new AddToWishlist(mockRepo);
  });

  it("should add item to wishlist successfully", async () => {
    vi.mocked(mockRepo.getWishlistById).mockResolvedValue(mockWishlist);
    vi.mocked(mockRepo.getWishlistItemsCount).mockResolvedValue(10);
    vi.mocked(mockRepo.getWishlistItems).mockResolvedValue([]);
    vi.mocked(mockRepo.addItem).mockResolvedValue(mockItem);

    const result = await useCase.execute({
      wishlistId: "wishlist-1",
      productId: "product-1",
      buyerId: "buyer-1",
    });

    expect(mockRepo.addItem).toHaveBeenCalledWith("wishlist-1", "product-1");
    expect(result).toEqual(mockItem);
  });

  it("should throw NotFoundError if wishlist doesn't exist", async () => {
    vi.mocked(mockRepo.getWishlistById).mockResolvedValue(null);

    await expect(
      useCase.execute({
        wishlistId: "wishlist-99",
        productId: "product-1",
        buyerId: "buyer-1",
      })
    ).rejects.toThrow(NotFoundError);
  });

  it("should throw ValidationError if wishlist is full (>= 200 items)", async () => {
    vi.mocked(mockRepo.getWishlistById).mockResolvedValue(mockWishlist);
    vi.mocked(mockRepo.getWishlistItemsCount).mockResolvedValue(200);

    await expect(
      useCase.execute({
        wishlistId: "wishlist-1",
        productId: "product-1",
        buyerId: "buyer-1",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should throw ConflictError if product already in wishlist", async () => {
    vi.mocked(mockRepo.getWishlistById).mockResolvedValue(mockWishlist);
    vi.mocked(mockRepo.getWishlistItemsCount).mockResolvedValue(10);
    vi.mocked(mockRepo.getWishlistItems).mockResolvedValue([mockItem]);

    await expect(
      useCase.execute({
        wishlistId: "wishlist-1",
        productId: "product-1",
        buyerId: "buyer-1",
      })
    ).rejects.toThrow(ConflictError);
  });
});
