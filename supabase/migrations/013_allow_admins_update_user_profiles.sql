-- Drop existing policy if it exists (to allow re-running this migration)
DROP POLICY IF EXISTS "Admins can update user profiles" ON public.user_profile;

-- Allow admins to update user profiles (needed for admin dashboard to manage ambassador status, etc.)
CREATE POLICY "Admins can update user profiles"
  ON public.user_profile
  FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
