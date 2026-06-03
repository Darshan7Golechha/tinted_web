-- ─── PHASE 1: SECURITY & AUXILIARY PROFILES ───
-- Run this migration before deploying Phase 1 code.

-- ── 1. LOCKOUT COLUMNS ON PROFILES ──
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS failed_login_attempts INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS lockout_until TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS profiles_lockout_idx
  ON public.profiles(email, lockout_until)
  WHERE lockout_until IS NOT NULL;

-- ── 2. ADMIN AUDIT LOG ──
-- Append-only. No UPDATE or DELETE granted.
CREATE TABLE IF NOT EXISTS public.admin_audit_log (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id     UUID        NOT NULL REFERENCES public.profiles(id),
  action       TEXT        NOT NULL,
  target_type  TEXT        NOT NULL,
  target_id    UUID,
  notes        TEXT,
  metadata     JSONB,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view audit log"
  ON public.admin_audit_log FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can insert audit log"
  ON public.admin_audit_log FOR INSERT
  WITH CHECK (public.is_admin());

-- Explicitly no UPDATE or DELETE policies — append-only by design.

CREATE INDEX IF NOT EXISTS audit_log_admin_id_idx    ON public.admin_audit_log(admin_id);
CREATE INDEX IF NOT EXISTS audit_log_action_idx      ON public.admin_audit_log(action);
CREATE INDEX IF NOT EXISTS audit_log_target_id_idx   ON public.admin_audit_log(target_id);
CREATE INDEX IF NOT EXISTS audit_log_created_at_idx  ON public.admin_audit_log(created_at DESC);

-- Only INSERT, not UPDATE/DELETE — enforced at grant level too.
GRANT SELECT, INSERT ON public.admin_audit_log TO authenticated, service_role;

-- ── 3. SELLER PROFILES ──
-- Separate from public.profiles. Created here so Domain 3 wizard has a table to write to.
CREATE TABLE IF NOT EXISTS public.seller_profiles (
  id                          UUID        PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  store_name                  TEXT        NOT NULL DEFAULT '',
  store_slug                  TEXT        UNIQUE,
  slug_changed_at             TIMESTAMPTZ,                     -- one-change enforcement
  bio                         TEXT,
  cover_photo_url             TEXT,
  city                        TEXT        NOT NULL DEFAULT '',
  state                       TEXT        NOT NULL DEFAULT '',
  specialization_tags         TEXT[]      NOT NULL DEFAULT '{}',
  is_verified                 BOOLEAN     NOT NULL DEFAULT false,
  verification_expires_at     TIMESTAMPTZ,
  kyc_status                  TEXT        NOT NULL DEFAULT 'pending'
    CHECK (kyc_status IN ('pending', 'submitted', 'approved', 'rejected')),
  catalog_pdf_url             TEXT,
  catalog_watermarked_url     TEXT,
  response_rate               NUMERIC,
  avg_response_hours          NUMERIC,
  fulfilment_rate             NUMERIC,
  total_sales                 INT         NOT NULL DEFAULT 0,
  is_bulk_ready               BOOLEAN     NOT NULL DEFAULT false,
  onboarding_step             INT         NOT NULL DEFAULT 1,  -- wizard progress (1-3)
  daily_product_count         INT         NOT NULL DEFAULT 0,
  daily_product_count_reset_at TIMESTAMPTZ,
  created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.seller_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view seller profiles"
  ON public.seller_profiles FOR SELECT USING (true);

CREATE POLICY "Sellers can insert own profile"
  ON public.seller_profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Sellers can update own profile"
  ON public.seller_profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins have full access to seller profiles"
  ON public.seller_profiles FOR ALL USING (public.is_admin());

CREATE INDEX IF NOT EXISTS seller_profiles_slug_idx
  ON public.seller_profiles(store_slug);
CREATE INDEX IF NOT EXISTS seller_profiles_kyc_status_idx
  ON public.seller_profiles(kyc_status);
CREATE INDEX IF NOT EXISTS seller_profiles_is_verified_idx
  ON public.seller_profiles(is_verified);

DROP TRIGGER IF EXISTS set_updated_at ON public.seller_profiles;
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.seller_profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

GRANT SELECT, INSERT, UPDATE ON public.seller_profiles TO authenticated, service_role;

-- ── 4. SELLER KYC (separate table — encrypted fields) ──
-- pan_encrypted and bank_account_encrypted store AES-256-GCM ciphertext.
-- Format: base64(iv):base64(ciphertext)
-- IFSC and account name are not sensitive on their own — stored plain.
CREATE TABLE IF NOT EXISTS public.seller_kyc (
  id                   UUID        PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  pan_encrypted        TEXT,
  bank_account_encrypted TEXT,
  bank_ifsc            TEXT,
  bank_account_name    TEXT,
  gst_number           TEXT,
  submitted_at         TIMESTAMPTZ,
  reviewed_at          TIMESTAMPTZ,
  reviewed_by          UUID        REFERENCES public.profiles(id),
  rejection_reason     TEXT,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.seller_kyc ENABLE ROW LEVEL SECURITY;

-- Sellers can read their own KYC status fields (not the encrypted columns —
-- those are decrypted only server-side, never sent to the client raw).
CREATE POLICY "Sellers can view own KYC"
  ON public.seller_kyc FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Sellers can insert own KYC"
  ON public.seller_kyc FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Sellers can update own KYC"
  ON public.seller_kyc FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins have full access to KYC"
  ON public.seller_kyc FOR ALL USING (public.is_admin());

DROP TRIGGER IF EXISTS set_updated_at ON public.seller_kyc;
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.seller_kyc
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

GRANT SELECT, INSERT, UPDATE ON public.seller_kyc TO authenticated, service_role;

-- ── 5. CORPORATE PROFILES ──
CREATE TABLE IF NOT EXISTS public.corporate_profiles (
  id                  UUID        PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_name        TEXT        NOT NULL DEFAULT '',
  gst_number          TEXT,
  billing_address     JSONB,
  contact_person      TEXT        NOT NULL DEFAULT '',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.corporate_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Corporate buyers can view own profile"
  ON public.corporate_profiles FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Corporate buyers can insert own profile"
  ON public.corporate_profiles FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Corporate buyers can update own profile"
  ON public.corporate_profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins have full access to corporate profiles"
  ON public.corporate_profiles FOR ALL USING (public.is_admin());

DROP TRIGGER IF EXISTS set_updated_at ON public.corporate_profiles;
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.corporate_profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

GRANT SELECT, INSERT, UPDATE ON public.corporate_profiles TO authenticated, service_role;

-- ── 6. UPDATE handle_new_user TRIGGER ──
-- Creates role-specific profile stubs at signup time so the wizard always
-- has a row to UPDATE rather than having to INSERT conditionally.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_role TEXT;
BEGIN
  v_role := COALESCE(NEW.raw_user_meta_data->>'role', 'buyer');
  IF v_role NOT IN ('buyer', 'seller', 'corporate') THEN
    v_role := 'buyer';
  END IF;

  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    v_role
  );

  IF v_role = 'seller' THEN
    INSERT INTO public.seller_profiles (id, store_name, city, state)
    VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data->>'store_name', ''),
      COALESCE(NEW.raw_user_meta_data->>'city', ''),
      COALESCE(NEW.raw_user_meta_data->>'state', '')
    );
  ELSIF v_role = 'corporate' THEN
    INSERT INTO public.corporate_profiles (id, company_name, contact_person)
    VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data->>'company_name', ''),
      COALESCE(NEW.raw_user_meta_data->>'full_name', '')
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
