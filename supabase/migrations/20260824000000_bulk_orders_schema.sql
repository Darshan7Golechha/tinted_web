-- ─── BULK ORDERS & BULK QUOTES SCHEMA ───

-- 1. Extend products table with bulk order configuration
ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS accepts_bulk_orders BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS min_bulk_quantity INTEGER DEFAULT 10 CHECK (min_bulk_quantity >= 1),
ADD COLUMN IF NOT EXISTS bulk_pricing_note TEXT,
ADD COLUMN IF NOT EXISTS production_lead_time_days INTEGER DEFAULT 7 CHECK (production_lead_time_days >= 1);

-- 2. Create Bulk Request Status Enum
DO $$ BEGIN
    CREATE TYPE public.bulk_request_status_enum AS ENUM (
        'REQUESTED',
        'UNDER_REVIEW',
        'NEGOTIATING',
        'QUOTED',
        'QUOTE_ACCEPTED',
        'PAYMENT_PENDING',
        'PAID',
        'IN_PRODUCTION',
        'READY_TO_SHIP',
        'SHIPPED',
        'DELIVERED',
        'COMPLETED',
        'REJECTED',
        'CANCELLED',
        'EXPIRED',
        'DISPUTED'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 3. Create bulk_requests Table
CREATE TABLE IF NOT EXISTS public.bulk_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    seller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    required_delivery_date TIMESTAMPTZ NOT NULL,
    customization_details TEXT NOT NULL,
    target_budget NUMERIC(10, 2) CHECK (target_budget > 0),
    delivery_location TEXT NOT NULL,
    additional_requirements TEXT,
    status public.bulk_request_status_enum NOT NULL DEFAULT 'REQUESTED',
    chat_id UUID REFERENCES public.chats(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Create bulk_quotes Table
CREATE TABLE IF NOT EXISTS public.bulk_quotes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bulk_request_id UUID NOT NULL REFERENCES public.bulk_requests(id) ON DELETE CASCADE,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    seller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price > 0),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    customization_included BOOLEAN NOT NULL DEFAULT true,
    customization_notes TEXT,
    shipping_cost NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (shipping_cost >= 0),
    subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal > 0),
    total_price NUMERIC(10, 2) NOT NULL CHECK (total_price > 0),
    valid_until TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'accepted', 'rejected', 'superseded', 'expired')),
    order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Extend chat_messages table message_type constraint
DO $$ BEGIN
    ALTER TABLE public.chat_messages DROP CONSTRAINT IF EXISTS chat_messages_message_type_check;
    ALTER TABLE public.chat_messages ADD CONSTRAINT chat_messages_message_type_check
    CHECK (message_type IN (
        'text',
        'image',
        'video',
        'pdf',
        'proposal',
        'bulk_request',
        'quote',
        'quote_revision',
        'system_event',
        'payment_request',
        'payment_completed',
        'order_created',
        'order_status_update'
    ));
EXCEPTION
    WHEN undefined_object THEN null;
END $$;

-- 6. Updated_at Triggers
DROP TRIGGER IF EXISTS handle_updated_at_bulk_requests ON public.bulk_requests;
CREATE TRIGGER handle_updated_at_bulk_requests
BEFORE UPDATE ON public.bulk_requests
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS handle_updated_at_bulk_quotes ON public.bulk_quotes;
CREATE TRIGGER handle_updated_at_bulk_quotes
BEFORE UPDATE ON public.bulk_quotes
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

-- 7. Indexes for performance
CREATE INDEX IF NOT EXISTS bulk_requests_buyer_id_idx ON public.bulk_requests(buyer_id);
CREATE INDEX IF NOT EXISTS bulk_requests_seller_id_idx ON public.bulk_requests(seller_id);
CREATE INDEX IF NOT EXISTS bulk_requests_product_id_idx ON public.bulk_requests(product_id);
CREATE INDEX IF NOT EXISTS bulk_requests_status_idx ON public.bulk_requests(status);
CREATE INDEX IF NOT EXISTS bulk_quotes_bulk_request_id_idx ON public.bulk_quotes(bulk_request_id);

-- 8. Enable Row Level Security (RLS)
ALTER TABLE public.bulk_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bulk_quotes ENABLE ROW LEVEL SECURITY;

-- 9. RLS Policies
DROP POLICY IF EXISTS "Participants can view bulk requests" ON public.bulk_requests;
CREATE POLICY "Participants can view bulk requests" ON public.bulk_requests
    FOR SELECT USING (
        auth.uid() = buyer_id OR auth.uid() = seller_id
    );

DROP POLICY IF EXISTS "Buyers can insert bulk requests" ON public.bulk_requests;
CREATE POLICY "Buyers can insert bulk requests" ON public.bulk_requests
    FOR INSERT WITH CHECK (
        auth.uid() = buyer_id
    );

DROP POLICY IF EXISTS "Participants can update bulk requests" ON public.bulk_requests;
CREATE POLICY "Participants can update bulk requests" ON public.bulk_requests
    FOR UPDATE USING (
        auth.uid() = buyer_id OR auth.uid() = seller_id
    );

DROP POLICY IF EXISTS "Participants can view bulk quotes" ON public.bulk_quotes;
CREATE POLICY "Participants can view bulk quotes" ON public.bulk_quotes
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.bulk_requests br
            WHERE br.id = bulk_quotes.bulk_request_id
            AND (br.buyer_id = auth.uid() OR br.seller_id = auth.uid())
        )
    );

DROP POLICY IF EXISTS "Sellers can insert bulk quotes" ON public.bulk_quotes;
CREATE POLICY "Sellers can insert bulk quotes" ON public.bulk_quotes
    FOR INSERT WITH CHECK (
        auth.uid() = seller_id
    );

DROP POLICY IF EXISTS "Participants can update bulk quotes" ON public.bulk_quotes;
CREATE POLICY "Participants can update bulk quotes" ON public.bulk_quotes
    FOR UPDATE USING (
        auth.uid() = seller_id OR
        EXISTS (
            SELECT 1 FROM public.bulk_requests br
            WHERE br.id = bulk_quotes.bulk_request_id
            AND br.buyer_id = auth.uid()
        )
    );

-- 10. Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bulk_requests TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bulk_quotes TO anon, authenticated, service_role;
