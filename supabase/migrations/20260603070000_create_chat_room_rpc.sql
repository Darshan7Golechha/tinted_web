-- ─── CREATE CHAT ROOM RPC ───

-- Create a secure function to insert chat and participants atomically
CREATE OR REPLACE FUNCTION public.create_chat_room(
    p_chat_id UUID,
    p_chat_type TEXT,
    p_context_id UUID,
    p_participant_ids UUID[]
)
RETURNS TABLE (
    id UUID,
    chat_type TEXT,
    context_id UUID,
    last_message TEXT,
    last_message_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
) AS $$
DECLARE
    v_participant_id UUID;
BEGIN
    -- 1. Security check: Only allow authenticated users to create chats they are a part of
    IF auth.role() = 'authenticated' AND NOT (auth.uid() = ANY(p_participant_ids)) THEN
        RAISE EXCEPTION 'You must be a participant in the chat you are creating.';
    END IF;

    -- 2. Insert chat row
    INSERT INTO public.chats (id, chat_type, context_id)
    VALUES (p_chat_id, p_chat_type, p_context_id);

    -- 3. Insert participant rows
    FOREACH v_participant_id IN ARRAY p_participant_ids LOOP
        INSERT INTO public.chat_participants (chat_id, user_id, unread_count)
        VALUES (p_chat_id, v_participant_id, 0);
    END LOOP;

    -- 4. Return the created chat row
    RETURN QUERY
    SELECT c.id, c.chat_type, c.context_id, c.last_message, c.last_message_at, c.created_at, c.updated_at
    FROM public.chats c
    WHERE c.id = p_chat_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execution permission on the function
GRANT EXECUTE ON FUNCTION public.create_chat_room TO anon, authenticated, service_role;
