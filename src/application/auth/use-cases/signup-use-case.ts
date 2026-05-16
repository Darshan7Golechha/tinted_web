import { z } from "zod";
import { AuthRepository, SignUpParams } from "@/domain/auth/repositories/auth-repository";
import { User } from "@/domain/auth/entities/user";
import { ValidationError } from "@/domain/shared/errors";
import { sanitizeText } from "@/infrastructure/utils/sanitize";

/**
 * Signup Input Schema
 * Enforces business rules for registration.
 */
export const signupSchema = z.object({
  email: z.string().email("Invalid email format").max(254),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(/[^a-zA-Z0-9]/, "Password must contain at least one special character"),
  fullName: z
    .string()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name must be under 100 characters"),
  role: z.enum(["buyer", "seller", "corporate"], {
    errorMap: () => ({ message: "Please select a valid role" }),
  }),
});

export type SignupInput = z.infer<typeof signupSchema> & {
  emailRedirectTo?: string;
};

/**
 * Signup Use Case
 * Orchestrates the registration flow.
 */
export class SignupUseCase {
  constructor(private readonly authRepository: AuthRepository) {}

  async execute(input: SignupInput): Promise<User> {
    // 1. Validate input
    const result = signupSchema.safeParse(input);
    if (!result.success) {
      const details: Record<string, string[]> = {};
      result.error.errors.forEach((err) => {
        const path = err.path[0] as string;
        if (!details[path]) details[path] = [];
        details[path].push(err.message);
      });
      throw new ValidationError("Validation failed", details);
    }

    // 2. Sanitize input
    const sanitizedInput: SignUpParams = {
      email: result.data.email.trim().toLowerCase(),
      password: result.data.password,
      fullName: sanitizeText(result.data.fullName),
      role: result.data.role,
      emailRedirectTo: input.emailRedirectTo,
    };

    // 3. Register user
    // The repository handles the duplicate check via Supabase error codes
    return await this.authRepository.signUp(sanitizedInput);
  }
}
