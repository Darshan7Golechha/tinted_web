-- ─── ADD ATOMIC CUSTOM REQUEST RESPONDER FUNCTION ───

CREATE OR REPLACE FUNCTION public.respond_to_custom_request(
  p_request_id UUID,
  p_seller_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- 1. Check if the seller has already responded
  IF EXISTS (
    SELECT 1 FROM public.custom_order_requests
    WHERE id = p_request_id AND p_seller_id = ANY(responded_seller_ids)
  ) THEN
    RAISE EXCEPTION 'Seller has already responded to this request.' USING ERRCODE = '23505';
  END IF;

  -- 2. Update the record atomically
  UPDATE public.custom_order_requests
  SET 
    responded_seller_ids = array_append(responded_seller_ids, p_seller_id),
    response_count = response_count + 1
  WHERE id = p_request_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Custom request not found.' USING ERRCODE = 'P0002';
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.respond_to_custom_request(UUID, UUID) TO anon, authenticated, service_role;
