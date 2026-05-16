import { z } from "zod";
import { AuthRepository } from "@/domain/auth/repositories/auth-repository";
import { User } from "@/domain/auth/entities/user";
import { ValidationError, UnauthorizedError } from "@/domain/shared/errors";
import { sanitizeText } from "@/infrastructure/utils/sanitize";

export const sellerOnboardingSchema = z.object({
  legalName: z.string().min(2, "Legal name is required").max(100),
  brandName: z.string().min(2, "Brand name is required").max(100),
  gstin: z.string().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, "Invalid GSTIN format"),
  pan: z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, "Invalid PAN format"),
  bankAccountNo: z.string().min(9, "Invalid bank account number").max(18),
  bankIfsc: z.string().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Invalid IFSC code"),
  bankName: z.string().min(2, "Bank name is required"),
});

export type SellerOnboardingInput = z.infer<typeof sellerOnboardingSchema>;

export class CompleteSellerOnboardingUseCase {
  constructor(private readonly authRepository: AuthRepository) {}

  async execute(userId: string, input: SellerOnboardingInput): Promise<User> {
    // 1. Verify user exists and is a seller
    const user = await this.authRepository.getCurrentUser();
    if (!user || user.id !== userId) {
      throw new UnauthorizedError("You must be logged in to complete onboarding");
    }
    if (user.role !== "seller") {
      throw new ValidationError("Only artisans can complete seller onboarding");
    }

    // 2. Validate input
    const result = sellerOnboardingSchema.safeParse(input);
    if (!result.success) {
      throw new ValidationError("Invalid onboarding data");
    }

    // 3. Sanitize and Update
    const updatedUser = await this.authRepository.updateProfile(userId, {
      legalName: sanitizeText(result.data.legalName),
      brandName: sanitizeText(result.data.brandName),
      gstin: result.data.gstin.toUpperCase(),
      pan: result.data.pan.toUpperCase(),
      bankAccountNo: result.data.bankAccountNo,
      bankIfsc: result.data.bankIfsc.toUpperCase(),
      bankName: sanitizeText(result.data.bankName),
      onboardingComplete: true,
      verificationStatus: "pending",
    });

    return updatedUser;
  }
}
