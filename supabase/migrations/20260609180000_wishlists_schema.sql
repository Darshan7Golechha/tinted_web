-- Create wishlists table
CREATE TABLE public.wishlists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    is_public BOOLEAN NOT NULL DEFAULT false,
    share_token UUID UNIQUE NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create wishlist_items table
CREATE TABLE public.wishlist_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wishlist_id UUID NOT NULL REFERENCES public.wishlists(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (wishlist_id, product_id)
);

-- Enable RLS
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist_items ENABLE ROW LEVEL SECURITY;

-- Wishlists RLS Policies
CREATE POLICY "Wishlists owner manage" 
    ON public.wishlists
    FOR ALL
    TO authenticated
    USING (auth.uid() = buyer_id)
    WITH CHECK (auth.uid() = buyer_id);

CREATE POLICY "Wishlists public select" 
    ON public.wishlists
    FOR SELECT
    TO anon, authenticated
    USING (is_public = true);

-- Wishlist Items RLS Policies
CREATE POLICY "Wishlist items owner manage" 
    ON public.wishlist_items
    FOR ALL
    TO authenticated
    USING (EXISTS (
        SELECT 1 FROM public.wishlists w 
        WHERE w.id = wishlist_items.wishlist_id AND w.buyer_id = auth.uid()
    ))
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.wishlists w 
        WHERE w.id = wishlist_items.wishlist_id AND w.buyer_id = auth.uid()
    ));

CREATE POLICY "Wishlist items public select" 
    ON public.wishlist_items
    FOR SELECT
    TO anon, authenticated
    USING (EXISTS (
        SELECT 1 FROM public.wishlists w 
        WHERE w.id = wishlist_items.wishlist_id AND w.is_public = true
    ));

-- DB Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.wishlists TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.wishlist_items TO authenticated;
GRANT SELECT ON public.wishlists TO anon;
GRANT SELECT ON public.wishlist_items TO anon;
GRANT ALL ON public.wishlists TO service_role;
GRANT ALL ON public.wishlist_items TO service_role;
