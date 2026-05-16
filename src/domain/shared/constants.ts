/**
 * Platform-wide constants.
 * Fixed lists used across multiple domains.
 */

/** Product categories — fixed list (18 items). */
export const PRODUCT_CATEGORIES = [
  "Jewelry & Accessories",
  "Home Décor",
  "Wall Art & Prints",
  "Candles & Fragrance",
  "Ceramics & Pottery",
  "Textiles & Fabrics",
  "Bags & Leather Goods",
  "Stationery & Paper",
  "Hampers & Gift Boxes",
  "Wedding & Bridal",
  "Baby & Kids",
  "Food & Edibles",
  "Plants & Planters",
  "Tech Accessories",
  "Eco-Friendly",
  "Corporate Gifts",
  "Festive Specials",
  "Custom / Personalised",
] as const;

/** Occasion tags — fixed list (15 items). */
export const OCCASION_TAGS = [
  "Birthday",
  "Anniversary",
  "Wedding",
  "Housewarming",
  "Baby Shower",
  "Thank You",
  "Diwali",
  "Rakhi",
  "Christmas",
  "New Year",
  "Valentine's Day",
  "Corporate / Office",
  "Work Anniversary",
  "Employee Gift",
  "Just Because",
  "Get Well Soon",
] as const;

/** Seller specialization tags — fixed list (27 items). */
export const SPECIALIZATION_TAGS = [
  "Wedding & Bridal",
  "Corporate Gifting",
  "Birthday Gifts",
  "Anniversary Gifts",
  "Festive / Diwali",
  "Festive / Rakhi",
  "Festive / Christmas",
  "Eco-Friendly",
  "Handmade Jewelry",
  "Home Décor",
  "Wall Art",
  "Custom Portraits",
  "Personalized Gifts",
  "Baby & Newborn",
  "Kids & Toys",
  "Candles & Fragrance",
  "Ceramics & Pottery",
  "Textiles & Fabric",
  "Leather Goods",
  "Paper & Stationery",
  "Digital Products",
  "Hampers & Gift Boxes",
  "Bulk Ready",
  "Quick Turnaround (48h)",
  "Luxury / Premium",
  "Under ₹500",
  "Pan-India Delivery",
] as const;

/** Platform commission rate. */
export const PLATFORM_FEE_RATE = 0.01; // 1%

/** Cancellation window in milliseconds. */
export const CANCELLATION_WINDOW_MS = 2 * 60 * 60 * 1000; // 2 hours

/** Review eligibility window in days. */
export const REVIEW_WINDOW_DAYS = 60;

/** Review edit window in days. */
export const REVIEW_EDIT_WINDOW_DAYS = 14;

/** Seller reply edit window in days. */
export const SELLER_REPLY_EDIT_WINDOW_DAYS = 7;

/** Return request window in days after delivery. */
export const RETURN_WINDOW_DAYS = 3;

/** Auto-complete window in days after delivery. */
export const AUTO_COMPLETE_DAYS = 7;

/** Custom order payment timeout in hours. */
export const CUSTOM_ORDER_PAYMENT_TIMEOUT_HOURS = 48;

/** Custom request expiry in days. */
export const CUSTOM_REQUEST_EXPIRY_DAYS = 30;

/** Max saved addresses per user. */
export const MAX_ADDRESSES = 4;

/** Max product images. */
export const MAX_PRODUCT_IMAGES = 8;

/** Max review images. */
export const MAX_REVIEW_IMAGES = 3;

/** Max reference images for custom requests. */
export const MAX_REFERENCE_IMAGES = 3;

/** Max wishlists per user. */
export const MAX_WISHLISTS = 50;

/** Max items per wishlist. */
export const MAX_WISHLIST_ITEMS = 200;

/** Max variants per product. */
export const MAX_PRODUCT_VARIANTS = 20;

/** Max collections per seller. */
export const MAX_SELLER_COLLECTIONS = 20;

/** Max products per collection. */
export const MAX_COLLECTION_PRODUCTS = 100;

/** Max homepage collections. */
export const MAX_HOMEPAGE_COLLECTIONS = 4;
