import { User, UserRole } from "@/domain/auth/entities/user";
import { Database } from "@/infrastructure/supabase/database.types";

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

export class AuthMapper {
  /**
   * Maps a Supabase profile row to a Domain User entity.
   */
  static toDomain(profile: ProfileRow): User {
    return {
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      avatarUrl: profile.avatar_url,
      role: profile.role as UserRole,
      phone: profile.phone,
      isActive: profile.is_active,
      onboardingComplete: profile.onboarding_complete,
      legalName: profile.legal_name || undefined,
      brandName: profile.brand_name || undefined,
      gstin: profile.gstin || undefined,
      pan: profile.pan || undefined,
      bankAccountNo: profile.bank_account_no || undefined,
      bankIfsc: profile.bank_ifsc || undefined,
      bankName: profile.bank_name || undefined,
      companyName: profile.company_name || undefined,
      companyRegNo: profile.company_reg_no || undefined,
      industry: profile.industry || undefined,
      verificationStatus: (profile.verification_status as User["verificationStatus"]) || undefined,
      verificationNotes: profile.verification_notes || undefined,
      createdAt: new Date(profile.created_at),
      updatedAt: new Date(profile.updated_at),
    };
  }
}
