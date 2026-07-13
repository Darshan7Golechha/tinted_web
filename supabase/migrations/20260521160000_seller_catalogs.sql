-- supabase/migrations/20260521160000_seller_catalogs.sql

CREATE TABLE IF NOT EXISTS public.seller_catalogs (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id       UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name            TEXT        NOT NULL,
  storage_path    TEXT        NOT NULL,  -- path inside catalogs bucket, e.g. seller-id/abc123.pdf
  cover_image_url TEXT,                  -- optional public URL from avatars/sellers bucket
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.seller_catalogs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Sellers can manage own catalogs"
  ON public.seller_catalogs FOR ALL
  USING (auth.uid() = seller_id)
  WITH CHECK (auth.uid() = seller_id);

CREATE POLICY "Anyone can view catalog metadata"
  ON public.seller_catalogs FOR SELECT
  USING (true);

CREATE INDEX IF NOT EXISTS seller_catalogs_seller_id_idx
  ON public.seller_catalogs(seller_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.seller_catalogs TO authenticated, service_role;
