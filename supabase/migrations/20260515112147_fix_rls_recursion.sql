-- Function to securely check if current user is admin without triggering RLS recursion
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = auth.uid() AND role = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fix infinite recursion in profiles admin policy
DROP POLICY IF EXISTS "Admins have full access to profiles" ON public.profiles;
CREATE POLICY "Admins have full access to profiles" 
ON public.profiles FOR ALL 
USING (public.is_admin());

-- Fix infinite recursion in seller_documents admin policy
DROP POLICY IF EXISTS "Admins have full access to documents" ON public.seller_documents;
CREATE POLICY "Admins have full access to documents"
ON public.seller_documents FOR ALL
USING (public.is_admin());
