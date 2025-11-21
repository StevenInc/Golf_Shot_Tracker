-- Allow admins to insert courses
CREATE POLICY "Admins can insert courses"
  ON public.course
  FOR INSERT
  WITH CHECK (public.is_admin());

-- Allow admins to update courses
CREATE POLICY "Admins can update courses"
  ON public.course
  FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Allow admins to delete courses (optional, for future use)
CREATE POLICY "Admins can delete courses"
  ON public.course
  FOR DELETE
  USING (public.is_admin());
