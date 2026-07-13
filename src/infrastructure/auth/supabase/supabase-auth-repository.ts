import { SupabaseClient } from "@supabase/supabase-js";
import { AuthRepository, SignUpParams, SignInParams } from "@/domain/auth/repositories/auth-repository";
import { User, Session } from "@/domain/auth/entities/user";
import { Database } from "@/infrastructure/supabase/database.types";
import { AuthMapper } from "./auth-mapper";
import { ConflictError, UnauthorizedError, NotFoundError } from "@/domain/shared/errors";

export class SupabaseAuthRepository implements AuthRepository {
  constructor(private readonly supabase: SupabaseClient<Database, any>) {}

  async signUp(params: SignUpParams): Promise<User> {
    const { data, error } = await this.supabase.auth.signUp({
      email: params.email,
      password: params.password!,
      options: {
        data: {
          full_name: params.fullName,
          role: params.role,
        },
        emailRedirectTo: params.emailRedirectTo,
      },
    });

    if (error) {
      if (error.message.includes("already registered")) {
        throw new ConflictError("An account with this email already exists. Try logging in instead.");
      }
      throw new Error(error.message);
    }

    if (!data.user) {
      throw new Error("Failed to create user.");
    }

    // After signup, the trigger handles profile creation. 
    // We fetch the profile to return the domain user.
    const { data: profile, error: profileError } = await this.supabase
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .single();

    if (profileError || !profile) {
      // In some cases (email confirmation required), the profile might not be available immediately via SELECT
      // We return a partial user or handle based on business logic.
      // For Tinted, we assume confirmation might be needed.
      return {
        id: data.user.id,
        email: data.user.email!,
        fullName: params.fullName,
        avatarUrl: null,
        role: params.role,
        phone: null,
        isActive: true,
        onboardingComplete: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    }

    return AuthMapper.toDomain(profile);
  }

  async signInWithOAuth(provider: 'google', redirectTo: string): Promise<string> {
    const { data, error } = await this.supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo,
      },
    });

    if (error) {
      throw new Error(error.message);
    }

    if (!data.url) {
      throw new Error('Failed to retrieve OAuth URL.');
    }

    return data.url;
  }

  async signIn(params: SignInParams): Promise<Session> {
    const { data, error } = await this.supabase.auth.signInWithPassword({
      email: params.email,
      password: params.password!,
    });

    if (error) {
      throw new UnauthorizedError("Invalid email or password.");
    }

    const { data: profile, error: profileError } = await this.supabase
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .single();

    if (profileError || !profile) {
      throw new NotFoundError("User profile");
    }

    const user = AuthMapper.toDomain(profile);

    return {
      user,
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresAt: new Date(data.session.expires_at! * 1000),
    };
  }

  async signOut(): Promise<void> {
    const { error } = await this.supabase.auth.signOut();
    if (error) throw new Error(error.message);
  }

  async getSession(): Promise<Session | null> {
    const { data: { session }, error } = await this.supabase.auth.getSession();
    if (error || !session) return null;

    const { data: profile } = await this.supabase
      .from("profiles")
      .select("*")
      .eq("id", session.user.id)
      .single();

    if (!profile) return null;

    return {
      user: AuthMapper.toDomain(profile),
      accessToken: session.access_token,
      refreshToken: session.refresh_token,
      expiresAt: new Date(session.expires_at! * 1000),
    };
  }

  async getCurrentUser(): Promise<User | null> {
    const { data: { user }, error } = await this.supabase.auth.getUser();
    if (error || !user) return null;

    const { data: profile } = await this.supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (!profile) return null;

    return AuthMapper.toDomain(profile);
  }

  async updateProfile(userId: string, data: Partial<User>): Promise<User> {
    const updateData: any = {
      full_name: data.fullName,
      avatar_url: data.avatarUrl,
      phone: data.phone,
      onboarding_complete: data.onboardingComplete,
      legal_name: data.legalName,
      brand_name: data.brandName,
      gstin: data.gstin,
      pan: data.pan,
      bank_account_no: data.bankAccountNo,
      bank_ifsc: data.bankIfsc,
      bank_name: data.bankName,
      company_name: data.companyName,
      company_reg_no: data.companyRegNo,
      industry: data.industry,
      verification_status: data.verificationStatus,
    };

    // Remove undefined fields
    Object.keys(updateData).forEach((key) => {
      if (updateData[key] === undefined) delete updateData[key];
    });

    const { data: profile, error } = await this.supabase
      .from("profiles")
      .update(updateData)
      .eq("id", userId)
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    if (!profile) throw new NotFoundError("Profile");

    return AuthMapper.toDomain(profile);
  }
}
