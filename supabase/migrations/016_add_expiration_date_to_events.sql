-- Add expiration_date column to events table
ALTER TABLE public.events
ADD COLUMN IF NOT EXISTS expiration_date TIMESTAMP WITH TIME ZONE;

-- Create index for better query performance when filtering by expiration date
CREATE INDEX IF NOT EXISTS idx_events_expiration_date
ON public.events(expiration_date);
