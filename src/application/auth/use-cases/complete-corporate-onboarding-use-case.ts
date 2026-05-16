import { z } from "zod";
import { AuthRepository } from "@/domain/auth/repositories/auth-repository";
import { User } from "@/domain/auth/entities/user";
import { ValidationError, UnauthorizedError } from "@/domain/shared/errors";
import { sanitizeText } from "@/infrastructure/utils/sanitize";

export const corporateOnboardingSchema = z.object({
  companyName: z.string().min(2, "Company name is required").max(100),
  companyRegNo: z.string().min(5, "Registration number is required"),
  gstin: z.string().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, "Invalid GSTIN format"),
  industry: z.string().min(2, "Industry is required"),
});

export type CorporateOnboardingInput = z.infer<typeof corporateOnboardingSchema>;

export class CompleteCorporateOnboardingUseCase {
  constructor(private readonly authRepository: AuthRepository) {}

  async execute(userId: string, input: CorporateOnboardingInput): Promise<User> {
    const user = await this.authRepository.getCurrentUser();
    if (!user || user.id !== userId) {
      throw new UnauthorizedError("You must be logged in to complete onboarding");
    }
    if (user.role !== "corporate") {
      throw new ValidationError("Only corporate clients can complete corporate onboarding");
    }

    const result = corporateOnboardingSchema.safeParse(input);
    if (!result.success) {
      throw new ValidationError("Invalid onboarding data");
    }

    const updatedUser = await this.authRepository.updateProfile(userId, {
      companyName: sanitizeText(result.data.companyName),
      companyRegNo: sanitizeText(result.data.companyRegNo),
      gstin: result.data.gstin.toUpperCase(),
      industry: sanitizeText(result.data.industry),
      onboardingComplete: true,
      verificationStatus: "pending",
    });

    return updatedUser;
  }
}
