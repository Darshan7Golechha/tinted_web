/**
 * Auto-generated Supabase types.
 * Run `npm run db:generate` to regenerate from your Supabase schema.
 *
 * This is a placeholder. Replace with actual generated types once
 * Supabase project is set up and tables are created.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          avatar_url: string | null;
          role: "buyer" | "seller" | "corporate" | "admin";
          phone: string | null;
          is_active: boolean;
          onboarding_complete: boolean;
          legal_name: string | null;
          brand_name: string | null;
          gstin: string | null;
          pan: string | null;
          bank_account_no: string | null;
          bank_ifsc: string | null;
          bank_name: string | null;
          company_name: string | null;
          company_reg_no: string | null;
          industry: string | null;
          verification_status: "pending" | "verified" | "rejected" | null;
          verification_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name: string;
          avatar_url?: string | null;
          role: "buyer" | "seller" | "corporate" | "admin";
          phone?: string | null;
          is_active?: boolean;
          onboarding_complete?: boolean;
          legal_name?: string | null;
          brand_name?: string | null;
          gstin?: string | null;
          pan?: string | null;
          bank_account_no?: string | null;
          bank_ifsc?: string | null;
          bank_name?: string | null;
          company_name?: string | null;
          company_reg_no?: string | null;
          industry?: string | null;
          verification_status?: "pending" | "verified" | "rejected" | null;
          verification_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string;
          avatar_url?: string | null;
          role?: "buyer" | "seller" | "corporate" | "admin";
          phone?: string | null;
          is_active?: boolean;
          onboarding_complete?: boolean;
          legal_name?: string | null;
          brand_name?: string | null;
          gstin?: string | null;
          pan?: string | null;
          bank_account_no?: string | null;
          bank_ifsc?: string | null;
          bank_name?: string | null;
          company_name?: string | null;
          company_reg_no?: string | null;
          industry?: string | null;
          verification_status?: "pending" | "verified" | "rejected" | null;
          verification_notes?: string | null;
          updated_at?: string;
        };
      };
      // Additional table types will be generated from the schema.
      // Run `npm run db:generate` after setting up Supabase tables.
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}
