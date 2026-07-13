import { WishlistRepository } from "@/domain/wishlist/repositories/WishlistRepository";
import { Wishlist } from "@/domain/wishlist/entities/Wishlist";
import { GiftListSharingService } from "@/domain/wishlist/services/GiftListSharingService";
import { NotFoundError } from "@/domain/shared/errors";

export interface ToggleWishlistPrivacyInput {
  wishlistId: string;
  buyerId: string;
  isPublic: boolean;
}

export class ToggleWishlistPrivacy {
  constructor(private readonly wishlistRepository: WishlistRepository) {}

  async execute(input: ToggleWishlistPrivacyInput): Promise<Wishlist> {
    const wishlist = await this.wishlistRepository.getWishlistById(
      input.wishlistId,
      input.buyerId
    );
    if (!wishlist) {
      throw new NotFoundError("Wishlist not found.");
    }

    const shareToken = input.isPublic ? GiftListSharingService.generateShareToken() : null;

    return this.wishlistRepository.updateWishlist(input.wishlistId, input.buyerId, {
      isPublic: input.isPublic,
      shareToken,
    });
  }
}
