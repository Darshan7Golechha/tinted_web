-- Grant privileges for profiles table
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO anon, authenticated, service_role;

-- Grant privileges for seller_documents table
GRANT SELECT, INSERT, UPDATE, DELETE ON public.seller_documents TO anon, authenticated, service_role;
