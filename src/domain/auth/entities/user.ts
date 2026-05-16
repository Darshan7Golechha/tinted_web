/**
 * Domain Entity: User
 * Central user type for all roles.
 */
export type UserRole = "buyer" | "seller" | "corporate" | "admin";

export interface User {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  role: UserRole;
  phone: string | null;
  isActive: boolean;
  onboardingComplete: boolean;
  
  // Onboarding / Verification Fields
  legalName?: string;
  brandName?: string;
  gstin?: string;
  pan?: string;
  bankAccountNo?: string;
  bankIfsc?: string;
  bankName?: string;
  companyName?: string;
  companyRegNo?: string;
  industry?: string;
  verificationStatus?: "pending" | "verified" | "rejected";
  verificationNotes?: string;

  createdAt: Date;
  updatedAt: Date;
}

export interface Session {
  accessToken: string;
  refreshToken: string;
  user: User;
  expiresAt: Date;
}
