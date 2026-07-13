-- ─── CHAT & MESSAGING SCHEMA ───

-- 1. Create chats table
CREATE TABLE IF NOT EXISTS public.chats (
    id UUID PRIMARY KEY,
    chat_type TEXT NOT NULL CHECK (chat_type IN ('direct', 'contextual')),
    context_id UUID, -- References custom_order_requests, bulk_enquiries, or orders
    last_message TEXT,
    last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Create chat_participants table
CREATE TABLE IF NOT EXISTS public.chat_participants (
    chat_id UUID NOT NULL REFERENCES public.chats(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    unread_count INTEGER NOT NULL DEFAULT 0 CHECK (unread_count >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (chat_id, user_id)
);

-- 3. Create chat_messages table
CREATE TABLE IF NOT EXISTS public.chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chat_id UUID NOT NULL REFERENCES public.chats(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    message_type TEXT NOT NULL CHECK (message_type IN ('text', 'image', 'video', 'pdf')),
    content TEXT NOT NULL,
    file_url TEXT,
    is_read_by_recipient BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Helper function to check if a user is a participant of a chat
CREATE OR REPLACE FUNCTION public.is_chat_participant(chat_id UUID, user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.chat_participants
        WHERE chat_participants.chat_id = is_chat_participant.chat_id
          AND chat_participants.user_id = is_chat_participant.user_id
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.increment_chat_unread_count(p_chat_id UUID, p_sender_id UUID)
RETURNS VOID AS $$
BEGIN
    UPDATE public.chat_participants
    SET unread_count = unread_count + 1
    WHERE chat_id = p_chat_id AND user_id != p_sender_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Enable Row Level Security (RLS)
ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- 6. RLS Policies

-- Chats Policies
DROP POLICY IF EXISTS "Participants can view chats" ON public.chats;
CREATE POLICY "Participants can view chats" ON public.chats
    FOR SELECT USING (
        public.is_chat_participant(id, auth.uid())
    );

DROP POLICY IF EXISTS "Authenticated users can insert chats" ON public.chats;
CREATE POLICY "Authenticated users can insert chats" ON public.chats
    FOR INSERT WITH CHECK (
        auth.role() = 'authenticated'
    );

DROP POLICY IF EXISTS "Participants can update chats" ON public.chats;
CREATE POLICY "Participants can update chats" ON public.chats
    FOR UPDATE USING (
        public.is_chat_participant(id, auth.uid())
    );

-- Chat Participants Policies
DROP POLICY IF EXISTS "Participants can view participant rows" ON public.chat_participants;
CREATE POLICY "Participants can view participant rows" ON public.chat_participants
    FOR SELECT USING (
        public.is_chat_participant(chat_id, auth.uid())
    );

DROP POLICY IF EXISTS "Users can insert participants for chats they belong to" ON public.chat_participants;
CREATE POLICY "Users can insert participants for chats they belong to" ON public.chat_participants
    FOR INSERT WITH CHECK (
        auth.uid() = user_id OR
        public.is_chat_participant(chat_id, auth.uid())
    );

DROP POLICY IF EXISTS "Participants can update participant rows" ON public.chat_participants;
CREATE POLICY "Participants can update participant rows" ON public.chat_participants
    FOR UPDATE USING (
        public.is_chat_participant(chat_id, auth.uid())
    );

-- Chat Messages Policies
DROP POLICY IF EXISTS "Participants can select messages" ON public.chat_messages;
CREATE POLICY "Participants can select messages" ON public.chat_messages
    FOR SELECT USING (
        public.is_chat_participant(chat_id, auth.uid())
    );

DROP POLICY IF EXISTS "Participants can insert messages" ON public.chat_messages;
CREATE POLICY "Participants can insert messages" ON public.chat_messages
    FOR INSERT WITH CHECK (
        sender_id = auth.uid() AND
        public.is_chat_participant(chat_id, auth.uid())
    );

DROP POLICY IF EXISTS "Participants can update messages" ON public.chat_messages;
CREATE POLICY "Participants can update messages" ON public.chat_messages
    FOR UPDATE USING (
        public.is_chat_participant(chat_id, auth.uid())
    );

-- 7. Updated At Trigger for chats
DROP TRIGGER IF EXISTS set_chats_updated_at ON public.chats;
CREATE TRIGGER set_chats_updated_at
BEFORE UPDATE ON public.chats
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

-- 8. Indexes for performance
CREATE INDEX IF NOT EXISTS chat_participants_user_id_idx ON public.chat_participants(user_id);
CREATE INDEX IF NOT EXISTS chat_participants_chat_id_idx ON public.chat_participants(chat_id);
CREATE INDEX IF NOT EXISTS chat_messages_chat_id_idx ON public.chat_messages(chat_id);
CREATE INDEX IF NOT EXISTS chat_messages_created_at_idx ON public.chat_messages(created_at);

-- 9. Storage Bucket setup for chat-media
INSERT INTO storage.buckets (id, name, public)
VALUES ('chat-media', 'chat-media', true)
ON CONFLICT (id) DO NOTHING;

-- Storage Policies for chat-media
DROP POLICY IF EXISTS "Participants can upload chat media" ON storage.objects;
CREATE POLICY "Participants can upload chat media" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'chat-media'
        AND auth.role() = 'authenticated'
        -- Extract first folder name from object name as chat_id and cast to UUID
        AND public.is_chat_participant(CAST((string_to_array(name, '/'))[1] AS UUID), auth.uid())
    );

DROP POLICY IF EXISTS "Participants can view chat media" ON storage.objects;
CREATE POLICY "Participants can view chat media" ON storage.objects
    FOR SELECT USING (
        bucket_id = 'chat-media'
        AND public.is_chat_participant(CAST((string_to_array(name, '/'))[1] AS UUID), auth.uid())
    );

DROP POLICY IF EXISTS "Participants can update chat media" ON storage.objects;
CREATE POLICY "Participants can update chat media" ON storage.objects
    FOR UPDATE USING (
        bucket_id = 'chat-media'
        AND public.is_chat_participant(CAST((string_to_array(name, '/'))[1] AS UUID), auth.uid())
    );

DROP POLICY IF EXISTS "Participants can delete chat media" ON storage.objects;
CREATE POLICY "Participants can delete chat media" ON storage.objects
    FOR DELETE USING (
        bucket_id = 'chat-media'
        AND public.is_chat_participant(CAST((string_to_array(name, '/'))[1] AS UUID), auth.uid())
    );

-- 10. Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chats TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_participants TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_messages TO anon, authenticated, service_role;
