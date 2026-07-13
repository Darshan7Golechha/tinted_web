import { WishlistRepository } from "@/domain/wishlist/repositories/WishlistRepository";
import { Wishlist } from "@/domain/wishlist/entities/Wishlist";
import { ValidationError } from "@/domain/shared/errors";

export interface CreateWishlistInput {
  buyerId: string;
  name: string;
}

export class CreateWishlist {
  constructor(private readonly wishlistRepository: WishlistRepository) {}

  async execute(input: CreateWishlistInput): Promise<Wishlist> {
    const name = input.name.trim();
    if (!name) {
      throw new ValidationError("Wishlist name is required.");
    }

    const currentLists = await this.wishlistRepository.getWishlists(input.buyerId);
    if (currentLists.length >= 50) {
      throw new ValidationError("Maximum limit of 50 wishlists reached.");
    }

    return this.wishlistRepository.createWishlist(input.buyerId, name);
  }
}
