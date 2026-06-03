-- ─── PRODUCT GRANTS & NOTIFY SCHEMA ───

-- 1. Create product_notify_me if not exists
CREATE TABLE IF NOT EXISTS public.product_notify_me (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  buyer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(product_id, email)
);

-- 2. Enable RLS
ALTER TABLE public.product_notify_me ENABLE ROW LEVEL SECURITY;

-- 3. RLS Policies
DROP POLICY IF EXISTS "Anyone can subscribe to notify me" ON public.product_notify_me;
CREATE POLICY "Anyone can subscribe to notify me" ON public.product_notify_me
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view their own notifications" ON public.product_notify_me;
CREATE POLICY "Users can view their own notifications" ON public.product_notify_me
  FOR SELECT USING (buyer_id = auth.uid() OR auth.uid() IS NULL);

-- 4. Rate limiting function
CREATE OR REPLACE FUNCTION check_and_increment_product_count(p_seller_id UUID)
RETURNS BOOLEAN AS $$
DECLARE v_updated INT;
BEGIN
  WITH updated AS (
    UPDATE seller_profiles SET
      daily_product_count = CASE
        WHEN daily_product_count_reset_at IS NULL
          OR daily_product_count_reset_at < NOW() - INTERVAL '1 day' THEN 1
        ELSE daily_product_count + 1
      END,
      daily_product_count_reset_at = CASE
        WHEN daily_product_count_reset_at IS NULL
          OR daily_product_count_reset_at < NOW() - INTERVAL '1 day' THEN NOW()
        ELSE daily_product_count_reset_at
      END
    WHERE id = p_seller_id
      AND (
        daily_product_count_reset_at IS NULL
        OR daily_product_count_reset_at < NOW() - INTERVAL '1 day'
        OR daily_product_count < 20
      )
    RETURNING 1
  )
  SELECT COUNT(*) INTO v_updated FROM updated;
  RETURN v_updated > 0;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Grants for tables
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_variants TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_images TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_notifications TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_notify_me TO anon, authenticated, service_role;

-- 6. Grants for functions
GRANT EXECUTE ON FUNCTION public.check_and_increment_product_count(UUID) TO anon, authenticated, service_role;
