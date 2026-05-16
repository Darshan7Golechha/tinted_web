-- ─── ONBOARDING & VERIFICATION SCHEMA ───

-- ── 1. UPDATE PROFILES ──
-- Adding fields for Seller & Corporate verification
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS legal_name TEXT,
ADD COLUMN IF NOT EXISTS brand_name TEXT,
ADD COLUMN IF NOT EXISTS gstin TEXT,
ADD COLUMN IF NOT EXISTS pan TEXT,
ADD COLUMN IF NOT EXISTS bank_account_no TEXT,
ADD COLUMN IF NOT EXISTS bank_ifsc TEXT,
ADD COLUMN IF NOT EXISTS bank_name TEXT,
ADD COLUMN IF NOT EXISTS company_name TEXT,
ADD COLUMN IF NOT EXISTS company_reg_no TEXT,
ADD COLUMN IF NOT EXISTS industry TEXT,
ADD COLUMN IF NOT EXISTS verification_status TEXT DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
ADD COLUMN IF NOT EXISTS verification_notes TEXT;

-- ── 2. SELLER DOCUMENTS TABLE ──
CREATE TABLE IF NOT EXISTS public.seller_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    document_type TEXT NOT NULL CHECK (document_type IN ('id_proof', 'address_proof', 'gst_certificate', 'company_reg')),
    file_url TEXT NOT NULL,
    file_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.seller_documents ENABLE ROW LEVEL SECURITY;

-- ── 3. RLS POLICIES ──

-- Sellers can only see their own documents
DROP POLICY IF EXISTS "Sellers can view own documents" ON public.seller_documents;
CREATE POLICY "Sellers can view own documents"
ON public.seller_documents FOR SELECT
USING (auth.uid() = seller_id);

-- Sellers can only insert their own documents
DROP POLICY IF EXISTS "Sellers can insert own documents" ON public.seller_documents;
CREATE POLICY "Sellers can insert own documents"
ON public.seller_documents FOR INSERT
WITH CHECK (auth.uid() = seller_id);

-- Admins can see everything
DROP POLICY IF EXISTS "Admins have full access to documents" ON public.seller_documents;
CREATE POLICY "Admins have full access to documents"
ON public.seller_documents FOR ALL
USING (public.is_admin());

-- ── 4. INDEXES ──
CREATE INDEX IF NOT EXISTS seller_documents_seller_id_idx ON public.seller_documents(seller_id);
CREATE INDEX IF NOT EXISTS seller_documents_status_idx ON public.seller_documents(status);
