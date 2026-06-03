-- ─── FIX ORDERS RLS RECURSION ───

-- 1. Helper function to check if a user can access an order (buyer or seller) without triggering RLS recursion
CREATE OR REPLACE FUNCTION public.can_access_order(order_id UUID, user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.orders
    WHERE id = order_id AND (buyer_id = user_id OR seller_id = user_id)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- 2. Helper function to check if a user is the buyer of an order
CREATE OR REPLACE FUNCTION public.can_insert_order_item(order_id UUID, user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.orders
    WHERE id = order_id AND buyer_id = user_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- 3. Re-create SELECT policy for order_items using helper function
DROP POLICY IF EXISTS "Participants can select own order items" ON public.order_items;
CREATE POLICY "Participants can select own order items" ON public.order_items
  FOR SELECT USING (
    public.can_access_order(order_id, auth.uid())
  );

-- 4. Re-create INSERT policy for order_items using helper function
DROP POLICY IF EXISTS "Authenticated can insert order items" ON public.order_items;
CREATE POLICY "Authenticated can insert order items" ON public.order_items
  FOR INSERT WITH CHECK (
    public.can_insert_order_item(order_id, auth.uid())
  );

-- 5. Re-create SELECT policy for order_status_logs using helper function
DROP POLICY IF EXISTS "Participants can select own status logs" ON public.order_status_logs;
CREATE POLICY "Participants can select own status logs" ON public.order_status_logs
  FOR SELECT USING (
    public.can_access_order(order_id, auth.uid())
  );

-- 6. Re-create INSERT policy for order_status_logs using helper function
DROP POLICY IF EXISTS "Participants can insert own status logs" ON public.order_status_logs;
CREATE POLICY "Participants can insert own status logs" ON public.order_status_logs
  FOR INSERT WITH CHECK (
    public.can_access_order(order_id, auth.uid())
  );
