-- ─── CREATE STORAGE BUCKETS AND RLS POLICIES ───

-- 1. Create buckets (ignoring if they already exist)
INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('avatars', 'avatars', true),
  ('sellers', 'sellers', true)
ON CONFLICT (id) DO NOTHING;

-- 3. RLS Policies for 'avatars' bucket
DROP POLICY IF EXISTS "Avatars are publicly accessible" ON storage.objects;
CREATE POLICY "Avatars are publicly accessible"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Users can upload their own avatars" ON storage.objects;
CREATE POLICY "Users can upload their own avatars"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'avatars' AND
    auth.role() = 'authenticated'
  );

DROP POLICY IF EXISTS "Users can update their own avatars" ON storage.objects;
CREATE POLICY "Users can update their own avatars"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'avatars' AND
    auth.uid() = owner
  );

DROP POLICY IF EXISTS "Users can delete their own avatars" ON storage.objects;
CREATE POLICY "Users can delete their own avatars"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'avatars' AND
    auth.uid() = owner
  );

-- 4. RLS Policies for 'sellers' bucket
DROP POLICY IF EXISTS "Seller assets are publicly accessible" ON storage.objects;
CREATE POLICY "Seller assets are publicly accessible"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'sellers');

DROP POLICY IF EXISTS "Sellers can upload seller assets" ON storage.objects;
CREATE POLICY "Sellers can upload seller assets"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'sellers' AND
    auth.role() = 'authenticated'
  );

DROP POLICY IF EXISTS "Sellers can update their own assets" ON storage.objects;
CREATE POLICY "Sellers can update their own assets"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'sellers' AND
    auth.uid() = owner
  );

DROP POLICY IF EXISTS "Sellers can delete their own assets" ON storage.objects;
CREATE POLICY "Sellers can delete their own assets"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'sellers' AND
    auth.uid() = owner
  );
