-- Private catalogs bucket. Signed URLs only — no public access.
INSERT INTO storage.buckets (id, name, public)
VALUES ('catalogs', 'catalogs', false)
ON CONFLICT (id) DO NOTHING;

-- Sellers can upload/update/delete only inside their own folder
CREATE POLICY "Sellers can write own catalog"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'catalogs'
  AND auth.uid()::text = (string_to_array(name, '/'))[1]
);

CREATE POLICY "Sellers can update own catalog"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'catalogs'
  AND auth.uid()::text = (string_to_array(name, '/'))[1]
);

CREATE POLICY "Sellers can delete own catalog"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'catalogs'
  AND auth.uid()::text = (string_to_array(name, '/'))[1]
);

-- Any authenticated user can read (needed for signed URL generation)
CREATE POLICY "Authenticated users can read catalogs"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'catalogs'
  AND auth.role() = 'authenticated'
);
