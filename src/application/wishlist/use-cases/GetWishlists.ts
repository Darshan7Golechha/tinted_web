import { WishlistRepository } from "@/domain/wishlist/repositories/WishlistRepository";
import { Wishlist } from "@/domain/wishlist/entities/Wishlist";

export interface GetWishlistsInput {
  buyerId: string;
}

export class GetWishlists {
  constructor(private readonly wishlistRepository: WishlistRepository) {}

  async execute(input: GetWishlistsInput): Promise<Wishlist[]> {
    const list = await this.wishlistRepository.getWishlists(input.buyerId);
    if (list.length === 0) {
      // Auto-bootstrap default wishlist
      const defaultList = await this.wishlistRepository.createWishlist(
        input.buyerId,
        "Saved Items"
      );
      return [defaultList];
    }
    return list;
  }
}
