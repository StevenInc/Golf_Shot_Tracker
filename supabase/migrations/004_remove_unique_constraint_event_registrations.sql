-- Remove unique constraint to allow multiple registrations for the same event
ALTER TABLE public.event_registrations
DROP CONSTRAINT IF EXISTS event_registrations_user_id_event_id_key;
