-- ─── FIX ADDRESSES SELECT RLS POLICY ───

-- Allow users (both buyers and sellers) to select addresses associated with orders they are participating in
DROP POLICY IF EXISTS "Users can view addresses linked to their orders" ON public.addresses;
CREATE POLICY "Users can view addresses linked to their orders" ON public.addresses
  FOR SELECT USING (
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.address_id = addresses.id
        AND (orders.buyer_id = auth.uid() OR orders.seller_id = auth.uid())
    )
  );
