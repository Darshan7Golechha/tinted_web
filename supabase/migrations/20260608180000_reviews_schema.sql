-- ============================================================
-- Domain 14: Reviews & Ratings — Database Schema
-- ============================================================

-- 1. Add rating columns to products table
ALTER TABLE public.products
    ADD COLUMN IF NOT EXISTS avg_rating NUMERIC(3,2) NOT NULL DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS review_count INTEGER NOT NULL DEFAULT 0;

-- 2. Create product_reviews table
CREATE TABLE public.product_reviews (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT NOT NULL CHECK (char_length(comment) >= 1 AND char_length(comment) <= 1000),
    images TEXT[] DEFAULT '{}',
    moderation_status TEXT NOT NULL DEFAULT 'approved'
        CHECK (moderation_status IN ('approved', 'flagged', 'held_for_review')),
    sentiment TEXT CHECK (sentiment IN ('positive', 'neutral', 'negative')),
    is_removed BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (buyer_id, product_id, order_id)
);

-- 3. Create vendor_reviews table
CREATE TABLE public.vendor_reviews (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    seller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT NOT NULL CHECK (char_length(comment) >= 1 AND char_length(comment) <= 1000),
    images TEXT[] DEFAULT '{}',
    moderation_status TEXT NOT NULL DEFAULT 'approved'
        CHECK (moderation_status IN ('approved', 'flagged', 'held_for_review')),
    sentiment TEXT CHECK (sentiment IN ('positive', 'neutral', 'negative')),
    is_removed BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (buyer_id, seller_id, order_id)
);

-- 4. Triggers: auto-update updated_at
CREATE TRIGGER handle_updated_at_product_reviews
    BEFORE UPDATE ON public.product_reviews
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_updated_at_vendor_reviews
    BEFORE UPDATE ON public.vendor_reviews
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- 5. Indexes (as per .cursorrules Section 10)
CREATE INDEX idx_product_reviews_product_id ON public.product_reviews (product_id, created_at DESC);
CREATE INDEX idx_product_reviews_buyer_id ON public.product_reviews (buyer_id);
CREATE INDEX idx_vendor_reviews_seller_id ON public.vendor_reviews (seller_id, created_at DESC);
CREATE INDEX idx_vendor_reviews_buyer_id ON public.vendor_reviews (buyer_id);

-- 6. Enable RLS
ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_reviews ENABLE ROW LEVEL SECURITY;

-- 7. RLS Policies: product_reviews
-- Anyone can read non-removed reviews
CREATE POLICY "Anyone can view active product reviews"
    ON public.product_reviews FOR SELECT
    USING (is_removed = false);

-- Authenticated buyers can insert their own reviews
CREATE POLICY "Buyers can submit product reviews"
    ON public.product_reviews FOR INSERT
    WITH CHECK (auth.uid() = buyer_id);

-- Buyers can update their own reviews (for future edit support)
CREATE POLICY "Buyers can update own product reviews"
    ON public.product_reviews FOR UPDATE
    USING (auth.uid() = buyer_id);

-- 8. RLS Policies: vendor_reviews
CREATE POLICY "Anyone can view active vendor reviews"
    ON public.vendor_reviews FOR SELECT
    USING (is_removed = false);

CREATE POLICY "Buyers can submit vendor reviews"
    ON public.vendor_reviews FOR INSERT
    WITH CHECK (auth.uid() = buyer_id);

CREATE POLICY "Buyers can update own vendor reviews"
    ON public.vendor_reviews FOR UPDATE
    USING (auth.uid() = buyer_id);

-- 9. Trigger function: recalculate product avg_rating and review_count
CREATE OR REPLACE FUNCTION public.update_product_ratings()
RETURNS TRIGGER AS $$
DECLARE
    target_product_id UUID;
BEGIN
    -- Determine which product to recalculate for
    IF TG_OP = 'DELETE' THEN
        target_product_id := OLD.product_id;
    ELSE
        target_product_id := NEW.product_id;
    END IF;

    -- Atomically update the products table with fresh aggregates
    UPDATE public.products
    SET
        avg_rating = COALESCE(
            (SELECT ROUND(AVG(rating)::NUMERIC, 2)
             FROM public.product_reviews
             WHERE product_id = target_product_id
               AND is_removed = false
               AND moderation_status = 'approved'),
            0.00
        ),
        review_count = COALESCE(
            (SELECT COUNT(*)
             FROM public.product_reviews
             WHERE product_id = target_product_id
               AND is_removed = false
               AND moderation_status = 'approved'),
            0
        )
    WHERE id = target_product_id;

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 10. Attach trigger to product_reviews
CREATE TRIGGER trg_update_product_ratings
    AFTER INSERT OR UPDATE OR DELETE ON public.product_reviews
    FOR EACH ROW
    EXECUTE FUNCTION public.update_product_ratings();
