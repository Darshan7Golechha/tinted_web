import { User, Session, UserRole } from "../entities/user";

export interface SignUpParams {
  email: string;
  password?: string;
  fullName: string;
  role: UserRole;
  emailRedirectTo?: string;
}

export interface SignInParams {
  email: string;
  password?: string;
}

/**
 * AuthRepository Interface
 * Follows the Port pattern in Hexagonal Architecture.
 */
export interface AuthRepository {
  /** Register a new user. */
  signUp(params: SignUpParams): Promise<User>;

  /** Authenticate an existing user. */
  signIn(params: SignInParams): Promise<Session>;

  /** Authenticate using an OAuth provider. Returns the OAuth URL to redirect to. */
  signInWithOAuth(provider: 'google', redirectTo: string): Promise<string>;

  /** Terminate the current session. */
  signOut(): Promise<void>;

  /** Retrieve the current authenticated session. */
  getSession(): Promise<Session | null>;

  /** Retrieve the current user's profile. */
  getCurrentUser(): Promise<User | null>;

  /** Update user profile data. */
  updateProfile(userId: string, data: Partial<User>): Promise<User>;
}
