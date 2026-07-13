export class GiftListSharingService {
  /**
   * Generates a unique secure token (UUID v4) for public sharing.
   */
  static generateShareToken(): string {
    return crypto.randomUUID();
  }
}
