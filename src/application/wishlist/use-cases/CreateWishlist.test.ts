import { describe, it, expect, vi, beforeEach } from "vitest";
import { CreateWishlist } from "./CreateWishlist";
import { WishlistRepository } from "@/domain/wishlist/repositories/WishlistRepository";
import { ValidationError } from "@/domain/shared/errors";
import { Wishlist } from "@/domain/wishlist/entities/Wishlist";

describe("CreateWishlist UseCase", () => {
  let useCase: CreateWishlist;
  let mockRepo: WishlistRepository;

  const mockWishlist: Wishlist = {
    id: "wishlist-1",
    buyerId: "buyer-1",
    name: "My Birthday Wishlist",
    isPublic: false,
    shareToken: null,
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
    useCase = new CreateWishlist(mockRepo);
  });

  it("should create a wishlist successfully", async () => {
    vi.mocked(mockRepo.getWishlists).mockResolvedValue([]);
    vi.mocked(mockRepo.createWishlist).mockResolvedValue(mockWishlist);

    const result = await useCase.execute({
      buyerId: "buyer-1",
      name: "My Birthday Wishlist",
    });

    expect(mockRepo.createWishlist).toHaveBeenCalledWith("buyer-1", "My Birthday Wishlist");
    expect(result).toEqual(mockWishlist);
  });

  it("should throw ValidationError if name is empty", async () => {
    await expect(
      useCase.execute({
        buyerId: "buyer-1",
        name: "   ",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("should throw ValidationError if user already has 50 wishlists", async () => {
    const existingLists = Array.from({ length: 50 }, (_, i) => ({
      ...mockWishlist,
      id: `wishlist-${i}`,
    }));
    vi.mocked(mockRepo.getWishlists).mockResolvedValue(existingLists);

    await expect(
      useCase.execute({
        buyerId: "buyer-1",
        name: "Wishlist 51",
      })
    ).rejects.toThrow(ValidationError);
  });
});
