import { describe, it, expect, vi, beforeEach } from "vitest";
import { SignupUseCase, signupSchema } from "./signup-use-case";
import { AuthRepository } from "@/domain/auth/repositories/auth-repository";
import { ValidationError, ConflictError } from "@/domain/shared/errors";

describe("SignupUseCase", () => {
  let useCase: SignupUseCase;
  let mockRepo: AuthRepository;

  beforeEach(() => {
    mockRepo = {
      signUp: vi.fn(),
      signIn: vi.fn(),
      signInWithOAuth: vi.fn(),
      signOut: vi.fn(),
      getSession: vi.fn(),
      getCurrentUser: vi.fn(),
      updateProfile: vi.fn(),
    };
    useCase = new SignupUseCase(mockRepo);
  });

  it("should successfully sign up a valid user", async () => {
    const input = {
      email: "test@example.com",
      password: "Password123!",
      fullName: "Test User",
      role: "buyer" as const,
    };

    const expectedUser = {
      id: "uuid",
      email: input.email,
      fullName: input.fullName,
      avatarUrl: null,
      role: input.role,
      phone: null,
      isActive: true,
      onboardingComplete: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    vi.mocked(mockRepo.signUp).mockResolvedValue(expectedUser);

    const result = await useCase.execute(input);

    expect(result).toEqual(expectedUser);
    expect(mockRepo.signUp).toHaveBeenCalledWith({
      email: input.email,
      password: input.password,
      fullName: input.fullName,
      role: input.role,
    });
  });

  it("should sanitize the full name", async () => {
    const input = {
      email: "test@example.com",
      password: "Password123!",
      fullName: "Test <script>alert('xss')</script> User",
      role: "buyer" as const,
    };

    await useCase.execute(input);

    expect(mockRepo.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        fullName: "Test  User", // script tag removed
      })
    );
  });

  it("should throw ValidationError if input is invalid", async () => {
    const input = {
      email: "invalid-email",
      password: "short",
      fullName: "",
      role: "invalid-role" as unknown as "buyer" | "seller" | "corporate",
    };

    await expect(useCase.execute(input)).rejects.toThrow(ValidationError);
  });

  it("should propagate ConflictError from repository", async () => {
    const input = {
      email: "test@example.com",
      password: "Password123!",
      fullName: "Test User",
      role: "buyer" as const,
    };

    vi.mocked(mockRepo.signUp).mockRejectedValue(new ConflictError("Email exists"));

    await expect(useCase.execute(input)).rejects.toThrow(ConflictError);
  });
});
