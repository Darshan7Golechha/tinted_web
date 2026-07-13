-- =============================================================================
-- Migration: Seller Balances View
-- Computes financial aggregates from ledger entries for manual payout tracking
-- =============================================================================

CREATE OR REPLACE VIEW public.seller_balances AS
SELECT 
  le.seller_id,
  sp.store_name,
  p.full_name as seller_name,
  SUM(CASE WHEN le.entry_type = 'seller_earning' THEN le.amount_paise ELSE 0 END) AS total_earned_paise,
  SUM(CASE WHEN le.entry_type = 'refund_deduction' THEN le.amount_paise ELSE 0 END) AS total_refunded_paise,
  SUM(CASE WHEN le.entry_type = 'payout_disbursed' THEN le.amount_paise ELSE 0 END) AS total_paid_paise,
  SUM(le.amount_paise) AS pending_payout_paise
FROM public.ledger_entries le
JOIN public.profiles p ON p.id = le.seller_id
LEFT JOIN public.seller_profiles sp ON sp.id = le.seller_id
GROUP BY le.seller_id, sp.store_name, p.full_name;

GRANT SELECT ON public.seller_balances TO authenticated, service_role;
