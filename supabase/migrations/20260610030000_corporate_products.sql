-- Alter products table to add corporate gifting fields
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS is_corporate BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS corporate_category TEXT NULL CHECK (corporate_category IN ('Employee Welcome Kits', 'Eco Friendly Gifts', 'Client Gifts', 'Employee Gifts', 'Drinkware', 'Promotional Products', 'Other'));

-- Add index for corporate products lookup
CREATE INDEX IF NOT EXISTS idx_products_corporate 
  ON public.products(is_corporate, is_published, is_archived) 
  WHERE is_corporate = true;

-- Private invoices bucket. Signed URLs only — no public access.
INSERT INTO storage.buckets (id, name, public)
VALUES ('invoices', 'invoices', false)
ON CONFLICT (id) DO NOTHING;

-- Policies for invoices
DROP POLICY IF EXISTS "Order participants and admins can read invoices" ON storage.objects;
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
