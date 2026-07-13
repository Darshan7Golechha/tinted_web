-- ─── ORDERS & BROADCAST SCHEMA ───

DROP TABLE IF EXISTS public.bulk_enquiries CASCADE;
DROP TABLE IF EXISTS public.custom_order_requests CASCADE;
DROP TABLE IF EXISTS public.order_status_logs CASCADE;
DROP TABLE IF EXISTS public.order_items CASCADE;
DROP TABLE IF EXISTS public.orders CASCADE;

-- 1. Create public.orders table
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('accepted', 'paid', 'processing', 'shipped', 'delivered', 'completed', 'cancelled', 'return_requested', 'refunded')),
  total_price NUMERIC(10,2) NOT NULL CHECK (total_price >= 0),
  shipping_cost NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (shipping_cost >= 0),
  gift_wrap_cost NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (gift_wrap_cost >= 0),
  platform_fee NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (platform_fee >= 0),
  gift_message TEXT,
  note_to_seller TEXT,
  address_id UUID REFERENCES public.addresses(id) ON DELETE SET NULL,
  checkout_session_id UUID,
  tracking_url TEXT,
  estimated_delivery_date TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  cancellation_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexing for orders
CREATE INDEX IF NOT EXISTS idx_orders_buyer_id ON public.orders(buyer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_seller_id ON public.orders(seller_id, status);

-- 2. Create public.order_items table
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL CHECK (quantity >= 1 AND quantity <= 99),
  unit_price NUMERIC(10,2) NOT NULL CHECK (unit_price >= 0),
  personalisation_details TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexing for order_items
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);

-- 3. Create public.order_status_logs table for auditing
CREATE TABLE IF NOT EXISTS public.order_status_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  old_status TEXT,
  new_status TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexing for status logs
CREATE INDEX IF NOT EXISTS idx_order_status_logs_order_id ON public.order_status_logs(order_id);

-- 4. Create public.custom_order_requests table (broadcast requests)
CREATE TABLE IF NOT EXISTS public.custom_order_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  budget_min NUMERIC(10,2) CHECK (budget_min >= 0),
  budget_max NUMERIC(10,2) CHECK (budget_max >= budget_min),
  deadline TIMESTAMPTZ,
  reference_images TEXT[] DEFAULT '{}'::TEXT[],
  expires_at TIMESTAMPTZ NOT NULL,
  response_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexing for custom requests
CREATE INDEX IF NOT EXISTS idx_custom_order_requests_buyer ON public.custom_order_requests(buyer_id);
CREATE INDEX IF NOT EXISTS idx_custom_order_requests_expires ON public.custom_order_requests(expires_at);

-- 5. Create public.bulk_enquiries table (broadcast bulk requests)
CREATE TABLE IF NOT EXISTS public.bulk_enquiries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  category TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity >= 1),
  budget_per_unit NUMERIC(10,2) CHECK (budget_per_unit >= 0),
  deadline TIMESTAMPTZ,
  branding_requirements TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexing for bulk enquiries
CREATE INDEX IF NOT EXISTS idx_bulk_enquiries_buyer ON public.bulk_enquiries(buyer_id);

-- 6. Enable Row-Level Security
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_order_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bulk_enquiries ENABLE ROW LEVEL SECURITY;

-- 7. RLS Policies

-- Orders Policies
DROP POLICY IF EXISTS "Participants can select own orders" ON public.orders;
CREATE POLICY "Participants can select own orders" ON public.orders
  FOR SELECT USING (auth.uid() = buyer_id OR auth.uid() = seller_id);

DROP POLICY IF EXISTS "Participants can update own orders" ON public.orders;
CREATE POLICY "Participants can update own orders" ON public.orders
  FOR UPDATE USING (auth.uid() = buyer_id OR auth.uid() = seller_id);

DROP POLICY IF EXISTS "Authenticated users can insert orders" ON public.orders;
CREATE POLICY "Authenticated users can insert orders" ON public.orders
  FOR INSERT WITH CHECK (auth.uid() = buyer_id);

-- Order Items Policies
DROP POLICY IF EXISTS "Participants can select own order items" ON public.order_items;
CREATE POLICY "Participants can select own order items" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = order_items.order_id
        AND (orders.buyer_id = auth.uid() OR orders.seller_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Authenticated can insert order items" ON public.order_items;
CREATE POLICY "Authenticated can insert order items" ON public.order_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = order_items.order_id
        AND orders.buyer_id = auth.uid()
    )
  );

-- Order Status Logs Policies
DROP POLICY IF EXISTS "Participants can select own status logs" ON public.order_status_logs;
CREATE POLICY "Participants can select own status logs" ON public.order_status_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = order_status_logs.order_id
        AND (orders.buyer_id = auth.uid() OR orders.seller_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Participants can insert own status logs" ON public.order_status_logs;
CREATE POLICY "Participants can insert own status logs" ON public.order_status_logs
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = order_status_logs.order_id
        AND (orders.buyer_id = auth.uid() OR orders.seller_id = auth.uid())
    )
  );

-- Custom Order Requests Policies
DROP POLICY IF EXISTS "Users can select custom requests" ON public.custom_order_requests;
CREATE POLICY "Users can select custom requests" ON public.custom_order_requests
  FOR SELECT USING (auth.uid() = buyer_id OR (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'seller' OR (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin');

DROP POLICY IF EXISTS "Buyers can manage own custom requests" ON public.custom_order_requests;
CREATE POLICY "Buyers can manage own custom requests" ON public.custom_order_requests
  FOR ALL USING (auth.uid() = buyer_id);

-- Bulk Enquiries Policies
DROP POLICY IF EXISTS "Users can select bulk enquiries" ON public.bulk_enquiries;
CREATE POLICY "Users can select bulk enquiries" ON public.bulk_enquiries
  FOR SELECT USING (auth.uid() = buyer_id OR (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'seller' OR (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin');

DROP POLICY IF EXISTS "Buyers can manage own bulk enquiries" ON public.bulk_enquiries;
CREATE POLICY "Buyers can manage own bulk enquiries" ON public.bulk_enquiries
  FOR ALL USING (auth.uid() = buyer_id);

-- 8. Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.orders TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.order_items TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.order_status_logs TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.custom_order_requests TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bulk_enquiries TO anon, authenticated, service_role;
