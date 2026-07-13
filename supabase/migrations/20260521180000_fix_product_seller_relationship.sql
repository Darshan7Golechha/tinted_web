-- Add foreign key constraint from products to seller_profiles to enable direct PostgREST joins
ALTER TABLE public.products
DROP CONSTRAINT IF EXISTS fk_products_seller_profiles;

-- Delete any products whose seller doesn't have a seller profile to prevent constraint violations
DELETE FROM public.products
WHERE seller_id NOT IN (SELECT id FROM public.seller_profiles);

ALTER TABLE public.products
ADD CONSTRAINT fk_products_seller_profiles
FOREIGN KEY (seller_id)
REFERENCES public.seller_profiles(id)
ON DELETE CASCADE;

