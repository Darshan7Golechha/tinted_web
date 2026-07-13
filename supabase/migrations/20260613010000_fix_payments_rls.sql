-- =============================================================================
-- Migration: Fix Payments RLS
-- Add policy to allow authenticated buyers to insert their own payment records
-- =============================================================================

CREATE POLICY "Buyers can insert own payments"
  ON public.payments FOR INSERT
  TO authenticated
  WITH CHECK (buyer_id = auth.uid());
