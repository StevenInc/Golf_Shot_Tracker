-- Add is_archived column to events table
ALTER TABLE public.events
ADD COLUMN IF NOT EXISTS is_archived BOOLEAN DEFAULT FALSE NOT NULL;

-- Create index for better query performance when filtering archived events
CREATE INDEX IF NOT EXISTS idx_events_is_archived
ON public.events(is_archived);

-- Allow admins to update events
CREATE POLICY "Admins can update events"
  ON public.events
  FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Allow admins to insert events
CREATE POLICY "Admins can insert events"
  ON public.events
  FOR INSERT
  WITH CHECK (public.is_admin());

-- Allow admins to delete events (optional, for future use)
CREATE POLICY "Admins can delete events"
  ON public.events
  FOR DELETE
  USING (public.is_admin());
