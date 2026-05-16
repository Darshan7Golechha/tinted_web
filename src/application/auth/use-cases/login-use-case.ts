import { z } from "zod";
import { AuthRepository, SignInParams } from "@/domain/auth/repositories/auth-repository";
import { Session } from "@/domain/auth/entities/user";
import { ValidationError } from "@/domain/shared/errors";

export const loginSchema = z.object({
  email: z.string().email("Invalid email format"),
  password: z.string().min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;

/**
 * Login Use Case
 * Orchestrates the authentication flow.
 */
export class LoginUseCase {
  constructor(private readonly authRepository: AuthRepository) {}

  async execute(input: LoginInput): Promise<Session> {
    const result = loginSchema.safeParse(input);
    if (!result.success) {
      throw new ValidationError("Invalid login details");
    }

    const params: SignInParams = {
      email: result.data.email.trim().toLowerCase(),
      password: result.data.password,
    };

    return await this.authRepository.signIn(params);
  }
}
