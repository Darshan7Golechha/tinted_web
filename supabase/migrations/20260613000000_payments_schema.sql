-- =============================================================================
-- Migration: Payments & Ledger Schema
-- Domain 11: Payments Integration (No Payouts)
-- =============================================================================

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. PAYMENTS TABLE
-- Tracks every Razorpay order/payment lifecycle
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.payments (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id              UUID NULL REFERENCES public.orders(id) ON DELETE SET NULL,
  checkout_session_id   UUID NOT NULL,
  buyer_id              UUID NOT NULL REFERENCES public.profiles(id),
  razorpay_order_id     TEXT NOT NULL UNIQUE,
  razorpay_payment_id   TEXT UNIQUE,
  razorpay_signature    TEXT,
  amount_paise          INTEGER NOT NULL CHECK (amount_paise > 0),
  currency              TEXT NOT NULL DEFAULT 'INR',
  status                TEXT NOT NULL DEFAULT 'created'
                        CHECK (status IN (
                          'created', 'authorized', 'captured',
                          'failed', 'expired',
                          'refunded', 'partially_refunded'
                        )),
  failure_reason        TEXT NULL,
  captured_at           TIMESTAMPTZ NULL,
  expires_at            TIMESTAMPTZ NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. LEDGER ENTRIES TABLE (immutable, append-only)
-- Single source of truth for all financial events
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.ledger_entries (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_type      TEXT NOT NULL CHECK (entry_type IN (
                    'payment_received', 'platform_commission', 'seller_earning',
                    'refund_issued', 'refund_deduction',
                    'adjustment'
                  )),
  order_id        UUID NULL REFERENCES public.orders(id) ON DELETE SET NULL,
  payment_id      UUID NULL REFERENCES public.payments(id) ON DELETE SET NULL,
  seller_id       UUID NULL REFERENCES public.profiles(id),
  buyer_id        UUID NULL REFERENCES public.profiles(id),
  amount_paise    INTEGER NOT NULL,
  running_balance_paise INTEGER NOT NULL DEFAULT 0,
  description     TEXT NOT NULL,
  metadata        JSONB NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. INDEXES
-- ─────────────────────────────────────────────────────────────────────────────
CREATE INDEX idx_payments_razorpay_order    ON public.payments(razorpay_order_id);
CREATE INDEX idx_payments_razorpay_payment  ON public.payments(razorpay_payment_id);
CREATE INDEX idx_payments_buyer_status      ON public.payments(buyer_id, status);
CREATE INDEX idx_payments_checkout_session  ON public.payments(checkout_session_id);
CREATE INDEX idx_ledger_seller_type         ON public.ledger_entries(seller_id, entry_type);
CREATE INDEX idx_ledger_order               ON public.ledger_entries(order_id);
CREATE INDEX idx_ledger_payment             ON public.ledger_entries(payment_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. ROW LEVEL SECURITY
-- ─────────────────────────────────────────────────────────────────────────────

-- Payments: buyer can SELECT own rows
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Buyers can view own payments"
  ON public.payments FOR SELECT
  TO authenticated
  USING (buyer_id = auth.uid());

CREATE POLICY "Service role full access on payments"
  ON public.payments FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Ledger entries: NO direct client access, service role only
ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role full access on ledger"
  ON public.ledger_entries FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Admin read-only on ledger (via profiles role check)
CREATE POLICY "Admins can read ledger entries"
  ON public.ledger_entries FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. UPDATED_AT TRIGGER for payments
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.update_payments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_payments_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. GRANT SERVICE ROLE ACCESS
-- ─────────────────────────────────────────────────────────────────────────────
GRANT ALL ON public.payments TO service_role;
GRANT ALL ON public.ledger_entries TO service_role;
GRANT SELECT, INSERT ON public.payments TO authenticated;
GRANT SELECT ON public.ledger_entries TO authenticated;
