-- Fix: Grant table permissions for reviews tables
-- RLS policies control row-level access, but GRANT controls table-level access.

-- product_reviews: anon can read, authenticated can read/write
GRANT SELECT ON public.product_reviews TO anon;
GRANT SELECT, INSERT, UPDATE ON public.product_reviews TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_reviews TO service_role;

-- vendor_reviews: anon can read, authenticated can read/write
GRANT SELECT ON public.vendor_reviews TO anon;
GRANT SELECT, INSERT, UPDATE ON public.vendor_reviews TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vendor_reviews TO service_role;
