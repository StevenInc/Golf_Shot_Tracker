-- Add is_archived column to event_registrations table
ALTER TABLE public.event_registrations
ADD COLUMN IF NOT EXISTS is_archived BOOLEAN DEFAULT FALSE NOT NULL;

-- Create index for better query performance when filtering archived registrations
CREATE INDEX IF NOT EXISTS idx_event_registrations_is_archived
ON public.event_registrations(is_archived);
