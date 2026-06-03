-- ─── ADD RESPONDED SELLER TRACKING TO CUSTOM REQUESTS ───

ALTER TABLE public.custom_order_requests 
  ADD COLUMN IF NOT EXISTS responded_seller_ids UUID[] DEFAULT '{}'::UUID[];
