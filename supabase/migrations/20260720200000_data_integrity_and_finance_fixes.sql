-- =============================================================================
-- Migration: Data Integrity, Stock Control & Financial Linkage Fixes (V7)
-- Addresses security definer permissions, accounting immutability & audit integrity
-- =============================================================================

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. HARD DELETE PREVENTION & ORDER HISTORY PROTECTION
-- ─────────────────────────────────────────────────────────────────────────────
-- Soft-deletion flags for products & orders
ALTER TABLE public.products 
  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.orders 
  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT false;

-- Update foreign keys on order_items to RESTRICT deletion when order history exists
ALTER TABLE public.order_items 
  DROP CONSTRAINT IF EXISTS order_items_order_id_fkey;

ALTER TABLE public.order_items 
  ADD CONSTRAINT order_items_order_id_fkey 
  FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE RESTRICT;

ALTER TABLE public.order_items 
  DROP CONSTRAINT IF EXISTS order_items_product_id_fkey;

ALTER TABLE public.order_items 
  ADD CONSTRAINT order_items_product_id_fkey 
  FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE RESTRICT;

ALTER TABLE public.order_items 
  DROP CONSTRAINT IF EXISTS order_items_variant_id_fkey;

ALTER TABLE public.order_items 
  ADD CONSTRAINT order_items_variant_id_fkey 
  FOREIGN KEY (variant_id) REFERENCES public.product_variants(id) ON DELETE RESTRICT;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. IMMUTABLE ORDER ADDRESS SNAPSHOTTING
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.orders 
  ADD COLUMN IF NOT EXISTS shipping_address_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. PAYOUTS TABLE, RLS & IMMUTABLE LEDGER LINKAGE
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.payouts (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id           UUID NOT NULL REFERENCES public.seller_profiles(id) ON DELETE RESTRICT,
  amount              NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  status              TEXT NOT NULL DEFAULT 'requested'
                      CHECK (status IN ('requested', 'initiated', 'processed', 'settled', 'failed')),
  payout_method       TEXT DEFAULT 'bank_transfer',
  razorpay_payout_id  TEXT NULL,
  initiated_at        TIMESTAMPTZ NULL,
  settled_at          TIMESTAMPTZ NULL,
  failure_reason      TEXT NULL,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Unique index on razorpay_payout_id to guarantee webhook idempotency
CREATE UNIQUE INDEX IF NOT EXISTS idx_payouts_razorpay_payout_id_unique 
  ON public.payouts (razorpay_payout_id) 
  WHERE razorpay_payout_id IS NOT NULL;

-- Enable RLS for payouts (No DELETE policy exists - financial records are immutable)
ALTER TABLE public.payouts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Sellers can view own payouts" ON public.payouts;
CREATE POLICY "Sellers can view own payouts" ON public.payouts
  FOR SELECT USING (auth.uid() = seller_id);

DROP POLICY IF EXISTS "Admins can view all payouts" ON public.payouts;
CREATE POLICY "Admins can view all payouts" ON public.payouts
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "Admins can update payouts" ON public.payouts;
CREATE POLICY "Admins can update payouts" ON public.payouts
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Explicit Grants: REVOKE write permissions from PUBLIC and authenticated users
REVOKE ALL ON public.payouts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.payouts TO authenticated;
GRANT ALL ON public.payouts TO service_role;

-- Ledger foreign keys: ON DELETE RESTRICT on order_id to protect financial audit trails
ALTER TABLE public.ledger_entries 
  ADD COLUMN IF NOT EXISTS order_id UUID NULL,
  ADD COLUMN IF NOT EXISTS payout_id UUID NULL REFERENCES public.payouts(id) ON DELETE SET NULL;

ALTER TABLE public.ledger_entries
  DROP CONSTRAINT IF EXISTS ledger_entries_order_id_fkey;

ALTER TABLE public.ledger_entries
  ADD CONSTRAINT ledger_entries_order_id_fkey 
  FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_ledger_order_id ON public.ledger_entries(order_id);
CREATE INDEX IF NOT EXISTS idx_ledger_payout_id ON public.ledger_entries(payout_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. MISSING UNIQUENESS CONSTRAINTS
-- ─────────────────────────────────────────────────────────────────────────────
-- Cart items uniqueness per buyer, product & variant
CREATE UNIQUE INDEX IF NOT EXISTS cart_items_buyer_product_variant_unique_idx 
  ON public.cart_items (buyer_id, product_id, COALESCE(variant_id, '00000000-0000-0000-0000-000000000000'));

-- Single review per order item / product purchase on product_reviews
ALTER TABLE public.product_reviews 
  DROP CONSTRAINT IF EXISTS reviews_order_product_user_unique;

ALTER TABLE public.product_reviews 
  ADD CONSTRAINT reviews_order_product_user_unique UNIQUE (order_id, product_id, buyer_id);

-- Single review per order / seller purchase on vendor_reviews
ALTER TABLE public.vendor_reviews 
  DROP CONSTRAINT IF EXISTS vendor_reviews_order_seller_user_unique;

ALTER TABLE public.vendor_reviews 
  ADD CONSTRAINT vendor_reviews_order_seller_user_unique UNIQUE (order_id, seller_id, buyer_id);

-- Product variant type + name uniqueness per product
ALTER TABLE public.product_variants 
  DROP CONSTRAINT IF EXISTS product_variants_prod_type_name_unique;

ALTER TABLE public.product_variants 
  ADD CONSTRAINT product_variants_prod_type_name_unique UNIQUE (product_id, variant_type, variant_name);

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. INVENTORY STOCK CONTROL & HARDENED RPC FUNCTIONS
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.product_variants 
  ADD COLUMN IF NOT EXISTS stock_quantity INTEGER NOT NULL DEFAULT 100 CHECK (stock_quantity >= 0);

ALTER TABLE public.products 
  ADD COLUMN IF NOT EXISTS stock_quantity INTEGER NOT NULL DEFAULT 100 CHECK (stock_quantity >= 0);

-- Atomic decrement function preventing race condition overselling
CREATE OR REPLACE FUNCTION public.decrement_product_stock(
  p_variant_id UUID,
  p_product_id UUID,
  p_quantity INTEGER
)
RETURNS BOOLEAN AS $$
DECLARE
  v_current_stock INT;
BEGIN
  IF p_quantity <= 0 THEN
    RETURN false;
  END IF;

  IF p_variant_id IS NOT NULL THEN
    SELECT stock_quantity INTO v_current_stock
    FROM public.product_variants
    WHERE id = p_variant_id FOR UPDATE;

    IF v_current_stock IS NULL OR v_current_stock < p_quantity THEN
      RETURN false;
    END IF;

    UPDATE public.product_variants
    SET stock_quantity = stock_quantity - p_quantity,
        stock_status = CASE WHEN (stock_quantity - p_quantity) <= 0 THEN 'out_of_stock' ELSE 'in_stock' END,
        updated_at = NOW()
    WHERE id = p_variant_id;
  ELSE
    SELECT stock_quantity INTO v_current_stock
    FROM public.products
    WHERE id = p_product_id FOR UPDATE;

    IF v_current_stock IS NULL OR v_current_stock < p_quantity THEN
      RETURN false;
    END IF;

    UPDATE public.products
    SET stock_quantity = stock_quantity - p_quantity,
        updated_at = NOW()
    WHERE id = p_product_id;
  END IF;

  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- SECURITY HARDENING: Revoke public execution to prevent PostgREST RPC exploitation
REVOKE EXECUTE ON FUNCTION public.decrement_product_stock(UUID, UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.decrement_product_stock(UUID, UUID, INTEGER) TO service_role;

-- Atomic increment function for cancellations and refunds
CREATE OR REPLACE FUNCTION public.increment_product_stock(
  p_variant_id UUID,
  p_product_id UUID,
  p_quantity INTEGER
)
RETURNS BOOLEAN AS $$
BEGIN
  IF p_quantity <= 0 THEN
    RETURN false;
  END IF;

  IF p_variant_id IS NOT NULL THEN
    UPDATE public.product_variants
    SET stock_quantity = stock_quantity + p_quantity,
        stock_status = 'in_stock',
        updated_at = NOW()
    WHERE id = p_variant_id;
  ELSE
    UPDATE public.products
    SET stock_quantity = stock_quantity + p_quantity,
        updated_at = NOW()
    WHERE id = p_product_id;
  END IF;

  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- SECURITY HARDENING: Revoke public execution for increment_product_stock
REVOKE EXECUTE ON FUNCTION public.increment_product_stock(UUID, UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_product_stock(UUID, UUID, INTEGER) TO service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. CHAT CONTEXT BACKFILL & MUTUAL EXCLUSIVITY CONSTRAINT
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.chats 
  ADD COLUMN IF NOT EXISTS product_id UUID NULL REFERENCES public.products(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS custom_request_id UUID NULL REFERENCES public.custom_order_requests(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_chats_product ON public.chats(product_id);
CREATE INDEX IF NOT EXISTS idx_chats_custom_request ON public.chats(custom_request_id);

-- Mutual exclusivity: product_id and custom_request_id cannot both be populated at the same time
ALTER TABLE public.chats 
  DROP CONSTRAINT IF EXISTS chats_context_exclusivity_check;

ALTER TABLE public.chats 
  ADD CONSTRAINT chats_context_exclusivity_check CHECK (
    NOT (product_id IS NOT NULL AND custom_request_id IS NOT NULL)
  ) NOT VALID;

ALTER TABLE public.chats VALIDATE CONSTRAINT chats_context_exclusivity_check;

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. SAFE CHECK CONSTRAINTS WITH NOT VALID & SEPARATE VALIDATION
-- ─────────────────────────────────────────────────────────────────────────────
-- Ensure custom_order_requests has status column
ALTER TABLE public.custom_order_requests 
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'open';

ALTER TABLE public.profiles 
  DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles 
  ADD CONSTRAINT profiles_role_check CHECK (role IN ('buyer', 'seller', 'corporate', 'admin')) NOT VALID;
ALTER TABLE public.profiles VALIDATE CONSTRAINT profiles_role_check;

ALTER TABLE public.orders 
  DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE public.orders 
  ADD CONSTRAINT orders_status_check CHECK (status IN ('pending', 'accepted', 'paid', 'processing', 'shipped', 'delivered', 'completed', 'cancelled', 'return_requested', 'refunded')) NOT VALID;
ALTER TABLE public.orders VALIDATE CONSTRAINT orders_status_check;

ALTER TABLE public.custom_order_requests 
  DROP CONSTRAINT IF EXISTS custom_requests_status_check;
ALTER TABLE public.custom_order_requests 
  ADD CONSTRAINT custom_requests_status_check CHECK (status IN ('open', 'fulfilled', 'cancelled')) NOT VALID;
ALTER TABLE public.custom_order_requests VALIDATE CONSTRAINT custom_requests_status_check;

-- ─────────────────────────────────────────────────────────────────────────────
-- 8. PRICE & BUDGET CHECK CONSTRAINTS
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.products 
  DROP CONSTRAINT IF EXISTS products_discounted_price_check;

ALTER TABLE public.products 
  ADD CONSTRAINT products_discounted_price_check 
  CHECK (discounted_price IS NULL OR discounted_price < price) NOT VALID;
ALTER TABLE public.products VALIDATE CONSTRAINT products_discounted_price_check;

ALTER TABLE public.custom_order_requests 
  DROP CONSTRAINT IF EXISTS custom_requests_budget_check;

ALTER TABLE public.custom_order_requests 
  ADD CONSTRAINT custom_requests_budget_check 
  CHECK (budget_min IS NULL OR budget_max IS NULL OR budget_min <= budget_max) NOT VALID;
ALTER TABLE public.custom_order_requests VALIDATE CONSTRAINT custom_requests_budget_check;

-- ─────────────────────────────────────────────────────────────────────────────
-- 9. UPDATED_AT TRIGGERS
-- ─────────────────────────────────────────────────────────────────────────────
DROP TRIGGER IF EXISTS set_updated_at ON public.payouts;
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.payouts
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_updated_at ON public.orders;
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
