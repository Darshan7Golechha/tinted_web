import { WishlistRepository } from "@/domain/wishlist/repositories/WishlistRepository";
import { ValidationError, NotFoundError } from "@/domain/shared/errors";

export interface DeleteWishlistInput {
  wishlistId: string;
  buyerId: string;
}

export class DeleteWishlist {
  constructor(private readonly wishlistRepository: WishlistRepository) {}

  async execute(input: DeleteWishlistInput): Promise<void> {
    const wishlist = await this.wishlistRepository.getWishlistById(
      input.wishlistId,
      input.buyerId
    );
    if (!wishlist) {
      throw new NotFoundError("Wishlist not found.");
    }

    if (wishlist.name === "Saved Items") {
      throw new ValidationError("Cannot delete your default wishlist.");
    }

    await this.wishlistRepository.deleteWishlist(input.wishlistId, input.buyerId);
  }
}
