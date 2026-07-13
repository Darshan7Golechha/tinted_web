-- =============================================================================
-- Migration: Add Payout Types to Ledger Constraint
-- Allows logging payout transactions directly in the general ledger
-- =============================================================================

ALTER TABLE public.ledger_entries 
  DROP CONSTRAINT IF EXISTS ledger_entries_entry_type_check;

ALTER TABLE public.ledger_entries 
  ADD CONSTRAINT ledger_entries_entry_type_check 
  CHECK (entry_type IN (
    'payment_received', 
    'platform_commission', 
    'seller_earning', 
    'refund_issued', 
    'refund_deduction', 
    'payout_disbursed', 
    'payout_failed', 
    'adjustment'
  ));
