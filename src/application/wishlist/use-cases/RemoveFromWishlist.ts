import { WishlistRepository } from "@/domain/wishlist/repositories/WishlistRepository";
import { NotFoundError } from "@/domain/shared/errors";

export interface RemoveFromWishlistInput {
  wishlistId: string;
  productId: string;
  buyerId: string;
}

export class RemoveFromWishlist {
  constructor(private readonly wishlistRepository: WishlistRepository) {}

  async execute(input: RemoveFromWishlistInput): Promise<void> {
    const wishlist = await this.wishlistRepository.getWishlistById(
      input.wishlistId,
      input.buyerId
    );
    if (!wishlist) {
      throw new NotFoundError("Wishlist not found.");
    }

    await this.wishlistRepository.removeItem(input.wishlistId, input.productId);
  }
}
