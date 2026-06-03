-- Grant SELECT privilege on seller_profiles to anon (guest users)
-- This is necessary so guest users can search products and view the home feed,
-- both of which join with the seller_profiles table.
GRANT SELECT ON public.seller_profiles TO anon;
