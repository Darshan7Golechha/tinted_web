import { z } from "zod";
import { PRODUCT_CATEGORIES } from "@/domain/shared/constants";

export const ALLOWED_PRODUCT_CATEGORIES = PRODUCT_CATEGORIES;

export const ALLOWED_OCCASION_TAGS = [
  "Birthday",
  "Anniversary",
  "Wedding",
  "Graduation",
  "Baby Shower",
  "Housewarming",
  "Diwali",
  "Christmas",
  "Valentine's Day",
  "Mother's Day",
  "Father's Day",
  "Raksha Bandhan",
  "Holi",
  "Eid",
  "Everyday",
] as const;

export const ProductTypeEnum = z.enum(["direct", "custom", "made_to_order"]);
export const StockStatusEnum = z.enum(["in_stock", "out_of_stock"]);

export const ProductVariantSchema = z.object({
  id: z.string().uuid().optional(),
  product_id: z.string().uuid().optional(),
  variant_type: z.string().max(50),
  variant_name: z.string().max(50),
  price_modifier: z.number().default(0),
  stock_status: StockStatusEnum.default("in_stock"),
  sort_order: z.number().default(0),
});

export const ProductImageSchema = z.object({
  id: z.string().uuid().optional(),
  product_id: z.string().uuid().optional(),
  image_url: z.string().min(1, "Image URL is required"),
  sort_order: z.number().default(0),
});

export const CreateProductInputBaseSchema = z.object({
  title: z.string().min(1, "Title is required").max(100, "Title is too long"),
  description: z.string().max(2000, "Description is too long"),
  price: z.number().positive("Price must be greater than 0"),
  discounted_price: z.number().optional().nullable(),
  product_type: ProductTypeEnum.default("direct"),
  category: z.string().min(1, "Category is required"),
  occasion_tags: z.array(z.string()).max(15).default([]),
  video_url: z.string().optional().nullable(),
  thumbnail_url: z.string().optional().nullable(),
  delivery_estimate: z.string().max(200).optional().nullable(),
  shipping_cost: z.number().min(0).default(0),
  moq: z.number().min(1).max(10000).default(1),
  gift_wrap_available: z.boolean().default(false),
  gift_wrap_price: z.number().min(0).optional().nullable(),
  personalisation_instructions: z.string().max(500).optional().nullable(),
  accepts_branding: z.boolean().default(false),
  accepts_bulk_orders: z.boolean().default(false).optional(),
  min_bulk_quantity: z.number().min(1).default(10).optional().nullable(),
  bulk_pricing_note: z.string().max(1000).optional().nullable(),
  production_lead_time_days: z.number().min(1).default(7).optional().nullable(),
  is_corporate: z.boolean().default(false).optional(),
  corporate_category: z.string().optional().nullable(),
  is_published: z.boolean().optional(),
  variants: z.array(ProductVariantSchema).max(20).default([]),
  images: z.array(ProductImageSchema).min(1, "At least one image is required").max(8, "Maximum 8 images allowed"),
});

export const CreateProductInputSchema = CreateProductInputBaseSchema.refine(data => {
  if (data.discounted_price !== null && data.discounted_price !== undefined) {
    return data.discounted_price < data.price;
  }
  return true;
}, {
  message: "Discounted price must be less than regular price",
  path: ["discounted_price"]
});

export const UpdateProductInputSchema = CreateProductInputBaseSchema.partial().extend({
  id: z.string().uuid(),
});

export type ProductType = z.infer<typeof ProductTypeEnum>;
export type StockStatus = z.infer<typeof StockStatusEnum>;
export type ProductVariant = z.infer<typeof ProductVariantSchema>;
export type ProductImage = z.infer<typeof ProductImageSchema>;
export type CreateProductInput = z.infer<typeof CreateProductInputSchema>;
export type UpdateProductInput = z.infer<typeof UpdateProductInputSchema>;

export interface Product extends Omit<CreateProductInput, "variants" | "images"> {
  id: string;
  seller_id: string;
  is_published: boolean;
  is_archived: boolean;
  created_at: Date;
  updated_at: Date;
  variants?: ProductVariant[];
  images?: ProductImage[];
  product_images?: ProductImage[];
  is_corporate?: boolean;
  corporate_category?: string | null;
  seller_is_verified?: boolean;
  avg_rating?: number;
  rating?: number;
  review_count?: number;
  total_reviews?: number;
}
