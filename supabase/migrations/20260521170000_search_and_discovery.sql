-- Create search_logs table
CREATE TABLE IF NOT EXISTS public.search_logs (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    query TEXT NOT NULL,
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    result_count INTEGER NOT NULL,
    filters_applied JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.search_logs ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Anyone can insert search logs" ON public.search_logs
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can select own search logs" ON public.search_logs
    FOR SELECT USING (auth.uid() = user_id);

-- Grants
GRANT ALL ON public.search_logs TO postgres;
GRANT ALL ON public.search_logs TO service_role;
GRANT INSERT ON public.search_logs TO authenticated, anon;
GRANT SELECT ON public.search_logs TO authenticated;

-- Add a generated tsvector column to products for weighted full text search
ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS fts_vector tsvector
GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'B')
) STORED;

-- Create GIN indexes for search optimization
CREATE INDEX IF NOT EXISTS products_fts_idx ON public.products USING GIN (fts_vector);
CREATE INDEX IF NOT EXISTS products_category_idx ON public.products (category);
CREATE INDEX IF NOT EXISTS products_price_idx ON public.products (price);
CREATE INDEX IF NOT EXISTS products_occasion_tags_idx ON public.products USING GIN (occasion_tags);
