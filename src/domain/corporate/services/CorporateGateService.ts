import { Product } from "@/domain/products/entities/product";

export class CorporateGateService {
  /**
   * Returns true if a product requires the buyer to have the corporate role to purchase
   */
  static requiresCorporateRole(product: Product): boolean {
    return product.is_corporate === true;
  }

  /**
   * Returns true if a user's role satisfies the corporate requirement
   */
  static isCorporateBuyer(role: string): boolean {
    return role === "corporate";
  }
}
