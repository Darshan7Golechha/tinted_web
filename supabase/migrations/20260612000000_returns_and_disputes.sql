-- ============================================================
-- Domain 20-21: Returns & Disputes — Database Schema
-- ============================================================

-- 1. Create return_requests table
CREATE TABLE IF NOT EXISTS public.return_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    seller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    reason TEXT NOT NULL CHECK (reason IN ('damaged', 'wrong_item')),
    images TEXT[] NOT NULL DEFAULT '{}',
    description TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'disputed', 'resolved', 'rejected')),
    response TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.return_requests ENABLE ROW LEVEL SECURITY;

-- Policies:
-- Buyers can select their own return requests
DROP POLICY IF EXISTS "Buyers can view own return requests" ON public.return_requests;
CREATE POLICY "Buyers can view own return requests"
ON public.return_requests FOR SELECT
USING (auth.uid() = buyer_id);

-- Sellers can select their own return requests
DROP POLICY IF EXISTS "Sellers can view own return requests" ON public.return_requests;
CREATE POLICY "Sellers can view own return requests"
ON public.return_requests FOR SELECT
USING (auth.uid() = seller_id);

-- Admins can view everything
DROP POLICY IF EXISTS "Admins have full access to return requests" ON public.return_requests;
CREATE POLICY "Admins have full access to return requests"
ON public.return_requests FOR ALL
USING (public.is_admin());

-- 2. Create disputes table
CREATE TABLE IF NOT EXISTS public.disputes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    return_request_id UUID NOT NULL REFERENCES public.return_requests(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'under_review', 'resolved', 'closed')),
    decision TEXT CHECK (decision IN ('full_refund', 'partial_refund', 'no_refund', 'warning', 'suspension')),
    resolution_amount NUMERIC,
    admin_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.disputes ENABLE ROW LEVEL SECURITY;

-- Policies:
-- Admins have full access
DROP POLICY IF EXISTS "Admins have full access to disputes" ON public.disputes;
CREATE POLICY "Admins have full access to disputes"
ON public.disputes FOR ALL
USING (public.is_admin());

-- Buyers/Sellers can view disputes related to their return requests
DROP POLICY IF EXISTS "Buyers/Sellers can view own disputes" ON public.disputes;
CREATE POLICY "Buyers/Sellers can view own disputes"
ON public.disputes FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.return_requests
    WHERE return_requests.id = disputes.return_request_id
      AND (return_requests.buyer_id = auth.uid() OR return_requests.seller_id = auth.uid())
  )
);

-- Auto-update updated_at triggers
DROP TRIGGER IF EXISTS handle_updated_at_return_requests ON public.return_requests;
CREATE TRIGGER handle_updated_at_return_requests
    BEFORE UPDATE ON public.return_requests
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS handle_updated_at_disputes ON public.disputes;
CREATE TRIGGER handle_updated_at_disputes
    BEFORE UPDATE ON public.disputes
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.return_requests TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.disputes TO anon, authenticated, service_role;
