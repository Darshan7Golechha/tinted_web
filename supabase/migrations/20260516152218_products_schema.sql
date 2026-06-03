-- Drop existing legacy tables if any
DROP TABLE IF EXISTS public.product_notifications CASCADE;
DROP TABLE IF EXISTS public.product_images CASCADE;
DROP TABLE IF EXISTS public.product_variants CASCADE;
DROP TABLE IF EXISTS public.products CASCADE;
DROP TYPE IF EXISTS public.product_type_enum CASCADE;
DROP TYPE IF EXISTS public.stock_status_enum CASCADE;

-- Create Enums
CREATE TYPE public.product_type_enum AS ENUM ('direct', 'custom', 'made_to_order');
CREATE TYPE public.stock_status_enum AS ENUM ('in_stock', 'out_of_stock');

-- Create Products Table
CREATE TABLE public.products (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    seller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    price NUMERIC(8, 2) NOT NULL CHECK (price > 0),
    discounted_price NUMERIC(8, 2) CHECK (discounted_price < price),
    product_type public.product_type_enum NOT NULL DEFAULT 'direct',
    category TEXT NOT NULL,
    occasion_tags TEXT[] DEFAULT '{}',
    video_url TEXT,
    thumbnail_url TEXT,
    delivery_estimate VARCHAR(200),
    shipping_cost NUMERIC(6, 2) DEFAULT 0,
    moq INTEGER NOT NULL DEFAULT 1 CHECK (moq >= 1),
    gift_wrap_available BOOLEAN NOT NULL DEFAULT false,
    gift_wrap_price NUMERIC(6, 2),
    personalisation_instructions VARCHAR(500),
    accepts_branding BOOLEAN NOT NULL DEFAULT false,
    is_published BOOLEAN NOT NULL DEFAULT false,
    is_archived BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger to update updated_at
CREATE TRIGGER handle_updated_at_products
    BEFORE UPDATE ON public.products
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- Create Product Variants Table
CREATE TABLE public.product_variants (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    variant_type VARCHAR(50) NOT NULL,
    variant_name VARCHAR(50) NOT NULL,
    price_modifier NUMERIC(8, 2) NOT NULL DEFAULT 0,
    stock_status public.stock_status_enum NOT NULL DEFAULT 'in_stock',
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER handle_updated_at_product_variants
    BEFORE UPDATE ON public.product_variants
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- Create Product Images Table
CREATE TABLE public.product_images (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create Product Notifications Table
CREATE TABLE public.product_notifications (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    email TEXT NOT NULL,
    notified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(product_id, email)
);

-- ENABLE RLS
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_notifications ENABLE ROW LEVEL SECURITY;

-- POLICIES: products
-- Public read if published and not archived
CREATE POLICY "Public products are viewable by everyone" ON public.products
    FOR SELECT
    USING (is_published = true AND is_archived = false);

-- Sellers can view their own products regardless of status
CREATE POLICY "Sellers can view own products" ON public.products
    FOR SELECT
    USING (auth.uid() = seller_id);

-- Sellers can insert their own products
CREATE POLICY "Sellers can insert own products" ON public.products
    FOR INSERT
    WITH CHECK (auth.uid() = seller_id);

-- Sellers can update their own products
CREATE POLICY "Sellers can update own products" ON public.products
    FOR UPDATE
    USING (auth.uid() = seller_id);

-- Sellers can delete their own products
CREATE POLICY "Sellers can delete own products" ON public.products
    FOR DELETE
    USING (auth.uid() = seller_id);

-- POLICIES: product_variants
-- Public read if product is published
CREATE POLICY "Public variants are viewable by everyone" ON public.product_variants
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.products p 
            WHERE p.id = product_variants.product_id 
            AND p.is_published = true 
            AND p.is_archived = false
        )
    );

-- Sellers have full access to variants of their products
CREATE POLICY "Sellers can manage own product variants" ON public.product_variants
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.products p 
            WHERE p.id = product_variants.product_id 
            AND p.seller_id = auth.uid()
        )
    );

-- POLICIES: product_images
-- Public read if product is published
CREATE POLICY "Public images are viewable by everyone" ON public.product_images
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.products p 
            WHERE p.id = product_images.product_id 
            AND p.is_published = true 
            AND p.is_archived = false
        )
    );

-- Sellers have full access to images of their products
CREATE POLICY "Sellers can manage own product images" ON public.product_images
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.products p 
            WHERE p.id = product_images.product_id 
            AND p.seller_id = auth.uid()
        )
    );

-- POLICIES: product_notifications
-- Users can manage their own notifications
CREATE POLICY "Users can manage their own notifications" ON public.product_notifications
    FOR ALL
    USING (auth.uid() = user_id OR user_id IS NULL);

-- STORAGE BUCKET
INSERT INTO storage.buckets (id, name, public) VALUES ('product-media', 'product-media', true);

CREATE POLICY "Product media is publicly accessible"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'product-media');

CREATE POLICY "Sellers can upload product media"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'product-media' AND 
        auth.role() = 'authenticated'
    );

CREATE POLICY "Sellers can update and delete their own product media"
    ON storage.objects FOR UPDATE
    USING (
        bucket_id = 'product-media' AND 
        auth.uid() = owner
    );

CREATE POLICY "Sellers can delete their own product media"
    ON storage.objects FOR DELETE
    USING (
        bucket_id = 'product-media' AND 
        auth.uid() = owner
    );
