import { WishlistRepository } from "@/domain/wishlist/repositories/WishlistRepository";
import { WishlistItem } from "@/domain/wishlist/entities/WishlistItem";
import { ValidationError, NotFoundError, ConflictError } from "@/domain/shared/errors";

export interface AddToWishlistInput {
  wishlistId: string;
  productId: string;
  buyerId: string;
}

export class AddToWishlist {
  constructor(private readonly wishlistRepository: WishlistRepository) {}

  async execute(input: AddToWishlistInput): Promise<WishlistItem> {
    const wishlist = await this.wishlistRepository.getWishlistById(
      input.wishlistId,
      input.buyerId
    );
    if (!wishlist) {
      throw new NotFoundError("Wishlist not found.");
    }

    // 1. Enforce max 200 items per wishlist
    const count = await this.wishlistRepository.getWishlistItemsCount(input.wishlistId);
    if (count >= 200) {
      throw new ValidationError("Maximum limit of 200 items per wishlist reached.");
    }

    // 2. Prevent duplicates
    const currentItems = await this.wishlistRepository.getWishlistItems(input.wishlistId);
    const exists = currentItems.some((item) => item.productId === input.productId);
    if (exists) {
      throw new ConflictError("This item is already in your wishlist.");
    }

    return this.wishlistRepository.addItem(input.wishlistId, input.productId);
  }
}
