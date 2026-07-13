import { WishlistRepository } from "@/domain/wishlist/repositories/WishlistRepository";
import { Wishlist } from "@/domain/wishlist/entities/Wishlist";
import { WishlistItem } from "@/domain/wishlist/entities/WishlistItem";
import { NotFoundError } from "@/domain/shared/errors";

export interface GetSharedGiftListInput {
  shareToken: string;
}

export interface SharedGiftList {
  wishlist: Wishlist;
  items: WishlistItem[];
}

export class GetSharedGiftList {
  constructor(private readonly wishlistRepository: WishlistRepository) {}

  async execute(input: GetSharedGiftListInput): Promise<SharedGiftList> {
    const wishlist = await this.wishlistRepository.getWishlistByShareToken(
      input.shareToken
    );
    if (!wishlist || !wishlist.isPublic) {
      throw new NotFoundError("Gift list not found or is private.");
    }

    const items = await this.wishlistRepository.getWishlistItems(wishlist.id);
    return {
      wishlist,
      items,
    };
  }
}
