-- Drop existing policies if they exist (to allow re-running this migration)
DROP POLICY IF EXISTS "Ambassadors can view all payment history" ON public.payment_history;
DROP POLICY IF EXISTS "Ambassadors can view all user profiles" ON public.user_profile;
DROP POLICY IF EXISTS "Ambassadors can view all event registrations" ON public.event_registrations;

-- Create a security definer function to check if current user is an ambassador
-- This bypasses RLS to avoid infinite recursion
CREATE OR REPLACE FUNCTION public.is_ambassador()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.user_profile
    WHERE user_profile.id = auth.uid()
    AND user_profile.isAmbassador = true
  );
END;
$$;

-- Allow ambassadors to view all payment history records
CREATE POLICY "Ambassadors can view all payment history"
  ON public.payment_history
  FOR SELECT
  USING (public.is_ambassador());

-- Allow ambassadors to view all user profiles (needed for displaying user info in paid registrations)
CREATE POLICY "Ambassadors can view all user profiles"
  ON public.user_profile
  FOR SELECT
  USING (public.is_ambassador());

-- Allow ambassadors to view all event registrations
CREATE POLICY "Ambassadors can view all event registrations"
  ON public.event_registrations
  FOR SELECT
  USING (public.is_ambassador());
