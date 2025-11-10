-- Drop existing policy if it exists (to allow re-running this migration)
DROP POLICY IF EXISTS "Ambassadors can update event registrations" ON public.event_registrations;

-- Allow ambassadors to update event registrations (for check-in functionality)
CREATE POLICY "Ambassadors can update event registrations"
  ON public.event_registrations
  FOR UPDATE
  USING (public.is_ambassador())
  WITH CHECK (public.is_ambassador());
