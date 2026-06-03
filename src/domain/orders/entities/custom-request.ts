import { z } from "zod";

export interface CustomRequest {
  id: string;
  buyerId: string;
  title: string;
  category: string;
  description: string;
  budgetMin: number | null;
  budgetMax: number | null;
  deadline: Date | null;
  referenceImages: string[];
  expiresAt: Date;
  responseCount: number;
  respondedSellerIds: string[];
  requestType?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
}

export interface BulkEnquiry {
  id: string;
  buyerId: string;
  productId: string | null;
  category: string;
  quantity: number;
  budgetPerUnit: number | null;
  deadline: Date | null;
  brandingRequirements: string | null;
  notes: string | null;
  createdAt: Date;
}

// Allowed category list for custom orders
export const ALLOWED_CATEGORIES = [
  "Home Decor",
  "Clothing & Apparel",
  "Jewelry & Accessories",
  "Toys & Games",
  "Art & Paintings",
  "Stationery & Gifts",
  "Kitchen & Dining",
  "Bags & Purses",
];

export const CustomRequestInputSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(100, "Title cannot exceed 100 characters"),
  category: z.string().refine((cat) => ALLOWED_CATEGORIES.includes(cat), {
    message: "Invalid product category selected",
  }),
  description: z
    .string()
    .min(1, "Description is required")
    .max(500, "Description cannot exceed 500 characters"),
  budgetMin: z
    .number()
    .positive("Budget minimum must be greater than 0")
    .nullable()
    .optional(),
  budgetMax: z
    .number()
    .positive("Budget maximum must be greater than 0")
    .nullable()
    .optional(),
  deadline: z
    .string()
    .datetime({ precision: 3 })
    .transform((str) => new Date(str))
    .refine((date) => date > new Date(), {
      message: "Deadline must be a future date",
    })
    .nullable()
    .optional(),
  referenceImages: z.array(z.string()).max(3, "Maximum of 3 reference images allowed").default([]),
  requestType: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});

export const BulkEnquiryInputSchema = z.object({
  productId: z.string().uuid().nullable().optional(),
  category: z.string().refine((cat) => ALLOWED_CATEGORIES.includes(cat), {
    message: "Invalid category selected",
  }),
  quantity: z.number().int().min(1, "Quantity must be at least 1"),
  budgetPerUnit: z
    .number()
    .positive("Budget per unit must be greater than 0")
    .nullable()
    .optional(),
  deadline: z
    .string()
    .datetime({ precision: 3 })
    .transform((str) => new Date(str))
    .refine((date) => date > new Date(), {
      message: "Deadline must be a future date",
    })
    .nullable()
    .optional(),
  brandingRequirements: z
    .string()
    .max(500, "Branding requirements cannot exceed 500 characters")
    .nullable()
    .optional(),
  notes: z
    .string()
    .max(1000, "Notes cannot exceed 1000 characters")
    .nullable()
    .optional(),
});

export type CustomRequestInput = z.infer<typeof CustomRequestInputSchema>;
export type BulkEnquiryInput = z.infer<typeof BulkEnquiryInputSchema>;
