import { describe, it, expect, vi, beforeEach } from "vitest";
import { ToggleWishlistPrivacy } from "./ToggleWishlistPrivacy";
import { WishlistRepository } from "@/domain/wishlist/repositories/WishlistRepository";
import { NotFoundError } from "@/domain/shared/errors";
import { Wishlist } from "@/domain/wishlist/entities/Wishlist";

describe("ToggleWishlistPrivacy UseCase", () => {
  let useCase: ToggleWishlistPrivacy;
  let mockRepo: WishlistRepository;

  const mockWishlist: Wishlist = {
    id: "wishlist-1",
    buyerId: "buyer-1",
    name: "Saved Items",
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
    useCase = new ToggleWishlistPrivacy(mockRepo);
  });

  it("should generate a share token when set public", async () => {
    vi.mocked(mockRepo.getWishlistById).mockResolvedValue(mockWishlist);
    vi.mocked(mockRepo.updateWishlist).mockImplementation(async (id, buyerId, updates) => ({
      ...mockWishlist,
      isPublic: updates.isPublic!,
      shareToken: updates.shareToken!,
    }));

    const result = await useCase.execute({
      wishlistId: "wishlist-1",
      buyerId: "buyer-1",
      isPublic: true,
    });

    expect(result.isPublic).toBe(true);
    expect(result.shareToken).not.toBeNull();
    expect(mockRepo.updateWishlist).toHaveBeenCalledWith("wishlist-1", "buyer-1", {
      isPublic: true,
      shareToken: result.shareToken,
    });
  });

  it("should clear share token when set private", async () => {
    vi.mocked(mockRepo.getWishlistById).mockResolvedValue({
      ...mockWishlist,
      isPublic: true,
      shareToken: "token-1",
    });
    vi.mocked(mockRepo.updateWishlist).mockImplementation(async (id, buyerId, updates) => ({
      ...mockWishlist,
      isPublic: updates.isPublic!,
      shareToken: updates.shareToken!,
    }));

    const result = await useCase.execute({
      wishlistId: "wishlist-1",
      buyerId: "buyer-1",
      isPublic: false,
    });

    expect(result.isPublic).toBe(false);
    expect(result.shareToken).toBeNull();
  });
});
