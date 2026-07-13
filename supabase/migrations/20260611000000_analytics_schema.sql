-- ============================================================
-- Domain 19: Seller Analytics Dashboard — Database Schema
-- ============================================================

-- 1. Create product_views table
CREATE TABLE IF NOT EXISTS public.product_views (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    buyer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexing for fast analytics lookups
CREATE INDEX IF NOT EXISTS idx_product_views_product_id ON public.product_views (product_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_product_views_created_at ON public.product_views (created_at DESC);

-- Enable RLS
ALTER TABLE public.product_views ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Anyone can insert product views" ON public.product_views;
CREATE POLICY "Anyone can insert product views" ON public.product_views
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Sellers can view own product views" ON public.product_views;
CREATE POLICY "Sellers can view own product views" ON public.product_views
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.products p
            WHERE p.id = product_views.product_id
              AND p.seller_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Admins can view all product views" ON public.product_views;
CREATE POLICY "Admins can view all product views" ON public.product_views
    FOR SELECT USING (
        (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
    );

-- 2. Create seller_insights table
CREATE TABLE IF NOT EXISTS public.seller_insights (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    seller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    insight TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.seller_insights ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Sellers can view own insights" ON public.seller_insights;
CREATE POLICY "Sellers can view own insights" ON public.seller_insights
    FOR SELECT USING (auth.uid() = seller_id);

DROP POLICY IF EXISTS "Admins can manage all insights" ON public.seller_insights;
CREATE POLICY "Admins can manage all insights" ON public.seller_insights
    FOR ALL USING (
        (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
    );

-- 3. Create Materialized View for product metrics aggregation
DROP MATERIALIZED VIEW IF EXISTS public.mv_seller_product_metrics CASCADE;
CREATE MATERIALIZED VIEW public.mv_seller_product_metrics AS
SELECT 
    p.id AS product_id,
    p.title,
    p.seller_id,
    p.category,
    p.price,
    COALESCE(SUM(oi.quantity), 0) AS total_quantity_sold,
    COALESCE(SUM(oi.quantity * oi.unit_price), 0) AS total_revenue,
    COUNT(DISTINCT o.buyer_id) FILTER (WHERE o.id IS NOT NULL) AS unique_buyers,
    COALESCE(v.view_count, 0) AS total_views
FROM public.products p
LEFT JOIN public.order_items oi ON oi.product_id = p.id
LEFT JOIN public.orders o ON o.id = oi.order_id AND o.status IN ('paid', 'processing', 'shipped', 'delivered', 'completed')
LEFT JOIN (
    SELECT product_id, COUNT(*) AS view_count
    FROM public.product_views
    GROUP BY product_id
) v ON v.product_id = p.id
GROUP BY p.id, p.title, p.seller_id, p.category, p.price, v.view_count;

-- Create Unique Index on Materialized View (Required for CONCURRENT refresh)
CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_seller_product_metrics_product_id ON public.mv_seller_product_metrics (product_id);

-- 4. Create RPC Function to Refresh Materialized View
CREATE OR REPLACE FUNCTION public.refresh_materialized_views()
RETURNS void SECURITY DEFINER AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY public.mv_seller_product_metrics;
END;
$$ LANGUAGE plpgsql;

-- 5. DB Grants
GRANT SELECT, INSERT ON public.product_views TO anon, authenticated, service_role;
GRANT SELECT ON public.seller_insights TO authenticated, service_role;
GRANT ALL ON public.seller_insights TO service_role;
GRANT SELECT ON public.mv_seller_product_metrics TO authenticated, service_role;
