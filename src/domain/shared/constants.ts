/**
 * Platform-wide constants.
 * Fixed lists used across multiple domains.
 */

/** Product categories — single canonical source of truth list (18 items). */
export const PRODUCT_CATEGORIES = [
  "Apparel",
  "Jewelry",
  "Home Decor",
  "Art & Collectibles",
  "Bath & Beauty",
  "Toys & Games",
  "Bags & Purses",
  "Accessories",
  "Craft Supplies",
  "Stationery",
  "Pet Supplies",
  "Electronics Accessories",
  "Books & Music",
  "Shoes",
  "Weddings",
  "Party Supplies",
  "Vintage",
  "Other",
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const CATEGORY_METADATA: Record<
  ProductCategory,
  {
    image: string;
    subcategories: string[];
  }
> = {
  "Apparel": {
    image: "https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&q=80&w=400",
    subcategories: ["Kurtas", "Sarees", "Stoles", "Dupattas", "Handloom", "Ethnic Wear"],
  },
  "Jewelry": {
    image: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&q=80&w=400",
    subcategories: ["Silver", "Beaded", "Terracotta", "Polki", "Jhumkas", "Necklaces"],
  },
  "Home Decor": {
    image: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&q=80&w=400",
    subcategories: ["Pottery", "Wall Hangings", "Rugs", "Cushions", "Candles", "Vases"],
  },
  "Art & Collectibles": {
    image: "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&q=80&w=400",
    subcategories: ["Paintings", "Clay Art", "Sketching", "DIY Kits", "Calligraphy"],
  },
  "Bath & Beauty": {
    image: "https://images.unsplash.com/photo-1608248597263-0057e05b4b13?auto=format&fit=crop&q=80&w=400",
    subcategories: ["Soaps", "Essential Oils", "Face Packs", "Body Scrubs", "Lotion Bars"],
  },
  "Toys & Games": {
    image: "https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&q=80&w=400",
    subcategories: ["Wooden Toys", "Dolls", "Puzzles", "Board Games", "Soft Toys"],
  },
  "Bags & Purses": {
    image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&q=80&w=400",
    subcategories: ["Tote Bags", "Clutches", "Backpacks", "Pouches", "Sling Bags"],
  },
  "Accessories": {
    image: "https://images.unsplash.com/photo-1523206489230-c012c64b2b48?auto=format&fit=crop&q=80&w=400",
    subcategories: ["Hairclips", "Scarves", "Belts", "Wallets", "Keychains"],
  },
  "Craft Supplies": {
    image: "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&q=80&w=400",
    subcategories: ["Yarn", "Beads", "Fabrics", "Stamps", "Resin Kits"],
  },
  "Stationery": {
    image: "https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&q=80&w=400",
    subcategories: ["Journals", "Planners", "Greeting Cards", "Bookmarks", "Notepads"],
  },
  "Pet Supplies": {
    image: "https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&q=80&w=400",
    subcategories: ["Pet Collars", "Pet Beds", "Bandanas", "Toys", "Treat Jars"],
  },
  "Electronics Accessories": {
    image: "https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&q=80&w=400",
    subcategories: ["Phone Cases", "Laptop Sleeves", "Cable Organizers", "AirPod Cases"],
  },
  "Books & Music": {
    image: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80&w=400",
    subcategories: ["Handmade Books", "Sheet Music", "Vinyl Care", "Custom Journals"],
  },
  "Shoes": {
    image: "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&q=80&w=400",
    subcategories: ["Mojris", "Juttis", "Hand-painted Sneakers", "Sandals"],
  },
  "Weddings": {
    image: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&q=80&w=400",
    subcategories: ["Favor Boxes", "Bridal Accessories", "Invites", "Decorations"],
  },
  "Party Supplies": {
    image: "https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&q=80&w=400",
    subcategories: ["Banners", "Cake Toppers", "Party Favors", "Confetti"],
  },
  "Vintage": {
    image: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&q=80&w=400",
    subcategories: ["Antiques", "Vintage Decor", "Collectibles", "Retro Art"],
  },
  "Other": {
    image: "https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&q=80&w=400",
    subcategories: ["Custom Items", "Miscellaneous", "Specialties"],
  },
};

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
