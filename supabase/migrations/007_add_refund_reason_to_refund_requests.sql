-- Add refund_reason column to refund_requests table
ALTER TABLE public.refund_requests
ADD COLUMN IF NOT EXISTS refund_reason TEXT;

-- Add comment to explain the column
COMMENT ON COLUMN public.refund_requests.refund_reason IS 'Reason category selected from dropdown (Video Quality, Photo Quality, Ambassador Issue, Weather, Other)';
