-- Fix column type
ALTER TABLE public.ticket_messages ALTER COLUMN attachments TYPE JSONB USING attachments::jsonb;
ALTER TABLE public.ticket_messages ALTER COLUMN attachments SET DEFAULT '[]'::jsonb;
NOTIFY pgrst, 'reload schema';
