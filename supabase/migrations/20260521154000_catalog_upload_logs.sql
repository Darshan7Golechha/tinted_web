CREATE TABLE IF NOT EXISTS public.catalog_upload_logs (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id   UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.catalog_upload_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Sellers can insert own upload logs"
  ON public.catalog_upload_logs FOR INSERT
  WITH CHECK (auth.uid() = seller_id);

CREATE POLICY "Sellers can view own upload logs"
  ON public.catalog_upload_logs FOR SELECT
  USING (auth.uid() = seller_id);

CREATE INDEX IF NOT EXISTS catalog_upload_logs_seller_id_idx
  ON public.catalog_upload_logs(seller_id, uploaded_at DESC);

GRANT SELECT, INSERT ON public.catalog_upload_logs TO authenticated, service_role;
