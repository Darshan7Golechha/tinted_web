-- Private invoices bucket. Signed URLs only — no public access.
INSERT INTO storage.buckets (id, name, public)
VALUES ('invoices', 'invoices', false)
ON CONFLICT (id) DO NOTHING;

-- Order participants (buyer, seller) and admins can read/download invoices
CREATE POLICY "Order participants and admins can read invoices"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'invoices'
  AND (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.orders
      WHERE id = (string_to_array(name, '/'))[1]::uuid
        AND (buyer_id = auth.uid() OR seller_id = auth.uid())
    )
  )
);
