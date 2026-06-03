-- ─── ADMIN SCHEMA ───

-- ── 1. ADMIN PROFILES ──
CREATE TABLE IF NOT EXISTS public.admin_profiles (
    id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    is_superadmin BOOLEAN NOT NULL DEFAULT false,
    two_fa_enabled BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;

-- Admins can view other admins
DROP POLICY IF EXISTS "Admins can view admin profiles" ON public.admin_profiles;
CREATE POLICY "Admins can view admin profiles" 
ON public.admin_profiles FOR SELECT 
USING (public.is_admin());

-- Superadmins have full access
CREATE OR REPLACE FUNCTION public.is_superadmin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.admin_profiles 
        WHERE id = auth.uid() AND is_superadmin = true
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP POLICY IF EXISTS "Superadmins have full access to admin profiles" ON public.admin_profiles;
CREATE POLICY "Superadmins have full access to admin profiles" 
ON public.admin_profiles FOR ALL 
USING (public.is_superadmin());

-- Trigger for updated_at
DROP TRIGGER IF EXISTS set_updated_at ON public.admin_profiles;
CREATE TRIGGER set_updated_at
BEFORE UPDATE ON public.admin_profiles
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

-- ── 2. ADMIN INVITES ──
CREATE TABLE IF NOT EXISTS public.admin_invites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL,
    token UUID NOT NULL DEFAULT gen_random_uuid(),
    expires_at TIMESTAMPTZ NOT NULL,
    created_by UUID NOT NULL REFERENCES public.profiles(id),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'used', 'expired')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.admin_invites ENABLE ROW LEVEL SECURITY;

-- Superadmins have full access to invites
DROP POLICY IF EXISTS "Superadmins have full access to invites" ON public.admin_invites;
CREATE POLICY "Superadmins have full access to invites" 
ON public.admin_invites FOR ALL 
USING (public.is_superadmin());

-- Allow anyone with a token to select (to verify invite)
DROP POLICY IF EXISTS "Anyone can verify an invite by token" ON public.admin_invites;
CREATE POLICY "Anyone can verify an invite by token" 
ON public.admin_invites FOR SELECT 
USING (true); -- Filter happens in application logic via `token = ?`

-- ── 3. INDEXES & GRANTS ──
CREATE INDEX IF NOT EXISTS admin_invites_token_idx ON public.admin_invites(token);
CREATE INDEX IF NOT EXISTS admin_invites_status_idx ON public.admin_invites(status);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_profiles TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_invites TO anon, authenticated, service_role;
