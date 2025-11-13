-- Drop existing policies if they exist (to allow re-running this migration)
DROP POLICY IF EXISTS "Admins can view all payment history" ON public.payment_history;
DROP POLICY IF EXISTS "Admins can view all user profiles" ON public.user_profile;
DROP POLICY IF EXISTS "Admins can view all event registrations" ON public.event_registrations;

-- Create a security definer function to check if current user is an admin
-- This bypasses RLS to avoid infinite recursion
CREATE OR REPLACE FUNCTION public.is_admin()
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
    AND user_profile.isAdmin = true
  );
END;
$$;

-- Allow admins to view all payment history records
CREATE POLICY "Admins can view all payment history"
  ON public.payment_history
  FOR SELECT
  USING (public.is_admin());

-- Allow admins to view all user profiles (needed for admin dashboard)
CREATE POLICY "Admins can view all user profiles"
  ON public.user_profile
  FOR SELECT
  USING (public.is_admin());

-- Allow admins to view all event registrations
CREATE POLICY "Admins can view all event registrations"
  ON public.event_registrations
  FOR SELECT
  USING (public.is_admin());
