-- Add admin policies for refund_requests table

-- Create policy: Admins can view all refund requests
CREATE POLICY "Admins can view all refund requests"
  ON public.refund_requests
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profile
      WHERE user_profile.id = auth.uid()
      AND user_profile.isadmin = true
    )
  );

-- Create policy: Admins can update refund requests
CREATE POLICY "Admins can update refund requests"
  ON public.refund_requests
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profile
      WHERE user_profile.id = auth.uid()
      AND user_profile.isadmin = true
    )
  );

-- Update the status check constraint to include 'refunded' instead of 'approved'
ALTER TABLE public.refund_requests
  DROP CONSTRAINT IF EXISTS refund_requests_status_check;

ALTER TABLE public.refund_requests
  ADD CONSTRAINT refund_requests_status_check
  CHECK (status IN ('pending', 'refunded', 'rejected', 'processed'));
