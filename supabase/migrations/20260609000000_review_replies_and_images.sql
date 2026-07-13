-- ============================================================
-- Domain 14 Extension: Seller Replies & Review Photo Uploads
-- ============================================================

-- 1. Alter product_reviews and vendor_reviews tables to support seller replies
ALTER TABLE public.product_reviews
  ADD COLUMN IF NOT EXISTS seller_reply TEXT NULL CHECK (char_length(seller_reply) >= 1 AND char_length(seller_reply) <= 1000),
  ADD COLUMN IF NOT EXISTS seller_replied_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS seller_reply_updated_at TIMESTAMPTZ NULL;

ALTER TABLE public.vendor_reviews
  ADD COLUMN IF NOT EXISTS seller_reply TEXT NULL CHECK (char_length(seller_reply) >= 1 AND char_length(seller_reply) <= 1000),
  ADD COLUMN IF NOT EXISTS seller_replied_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS seller_reply_updated_at TIMESTAMPTZ NULL;

-- 2. Create review-media storage bucket (public reads, authenticated writes)
INSERT INTO storage.buckets (id, name, public)
VALUES ('review-media', 'review-media', true)
ON CONFLICT (id) DO NOTHING;

-- 3. RLS Policies on storage.objects for review-media
-- Anyone can view review-media
DROP POLICY IF EXISTS "Review media is publicly accessible" ON storage.objects;
CREATE POLICY "Review media is publicly accessible"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'review-media');

-- Only review owner (buyer) can upload (auth.uid()::text matches the user folder prefix)
DROP POLICY IF EXISTS "Users can upload review media to their own folder" ON storage.objects;
CREATE POLICY "Users can upload review media to their own folder"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'review-media' AND
    auth.role() = 'authenticated' AND
    auth.uid()::text = (string_to_array(name, '/'))[1]
  );

-- Owner can update or delete their media
DROP POLICY IF EXISTS "Users can update their own review media" ON storage.objects;
CREATE POLICY "Users can update their own review media"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'review-media' AND
    auth.uid() = owner
  );

DROP POLICY IF EXISTS "Users can delete their own review media" ON storage.objects;
CREATE POLICY "Users can delete their own review media"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'review-media' AND
    auth.uid() = owner
  );

-- 4. RLS Update policies for sellers on reviews
-- Sellers can update reviews for their own products (to reply or edit reply)
DROP POLICY IF EXISTS "Sellers can reply to reviews on their products" ON public.product_reviews;
CREATE POLICY "Sellers can reply to reviews on their products"
    ON public.product_reviews FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.products p
            WHERE p.id = product_reviews.product_id
            AND p.seller_id = auth.uid()
        )
    );

-- Sellers can update reviews for their own store (to reply or edit reply)
DROP POLICY IF EXISTS "Sellers can reply to reviews on their store" ON public.vendor_reviews;
CREATE POLICY "Sellers can reply to reviews on their store"
    ON public.vendor_reviews FOR UPDATE
    USING (auth.uid() = seller_id);

-- 5. DB Grants
GRANT SELECT on public.product_reviews to anon;
GRANT SELECT on public.vendor_reviews to anon;

GRANT SELECT, INSERT, UPDATE on public.product_reviews to authenticated;
GRANT SELECT, INSERT, UPDATE on public.vendor_reviews to authenticated;

GRANT ALL on public.product_reviews to service_role;
GRANT ALL on public.vendor_reviews to service_role;
