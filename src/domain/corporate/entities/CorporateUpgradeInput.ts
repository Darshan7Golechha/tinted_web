import { z } from "zod";

const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const CorporateUpgradeInputSchema = z.object({
  company_name: z.string().min(2, "Company name must be at least 2 characters").max(200, "Company name is too long"),
  gst_number: z.string().regex(gstinRegex, "Invalid GST number format").optional().or(z.literal("")),
  industry: z.string().min(2, "Industry must be at least 2 characters").max(100, "Industry is too long"),
  billing_address_line1: z.string().min(1, "Billing address line 1 is required").max(200, "Address is too long"),
  billing_address_line2: z.string().optional().or(z.literal("")),
  billing_city: z.string().min(1, "City is required"),
  billing_state: z.string().min(1, "State is required"),
  billing_pincode: z.string().regex(/^[0-9]{6}$/, "Pincode must be exactly 6 digits"),
});

export type CorporateUpgradeInput = z.infer<typeof CorporateUpgradeInputSchema>;
