import { z } from "zod";

export interface Address {
  id: string;
  userId: string;
  label: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const AddressInputSchema = z.object({
  label: z
    .string()
    .min(1, "Label is required")
    .max(50, "Label cannot exceed 50 characters"),
  line1: z
    .string()
    .min(1, "Address line 1 is required")
    .max(200, "Address line 1 cannot exceed 200 characters"),
  line2: z
    .string()
    .max(200, "Address line 2 cannot exceed 200 characters")
    .nullable()
    .optional(),
  city: z
    .string()
    .min(1, "City is required")
    .max(100, "City cannot exceed 100 characters"),
  state: z
    .string()
    .min(1, "State is required")
    .max(100, "State cannot exceed 100 characters"),
  pincode: z
    .string()
    .length(6, "Pincode must be exactly 6 digits")
    .regex(/^[0-9]{6}$/, "Pincode must contain only numbers"),
  isDefault: z.boolean().default(false),
});

export type AddressInput = z.infer<typeof AddressInputSchema>;
