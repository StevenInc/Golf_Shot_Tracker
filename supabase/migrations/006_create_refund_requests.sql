-- Create refund_requests table
CREATE TABLE IF NOT EXISTS public.refund_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  payment_id UUID NOT NULL REFERENCES public.payment_history(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.course(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  payment_intent_id TEXT NOT NULL,
  course_name TEXT NOT NULL,
  event_name TEXT NOT NULL,
  event_date TIMESTAMP WITH TIME ZONE NOT NULL,
  amount NUMERIC(10, 2) NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'processed')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create index on user_id for faster queries
CREATE INDEX IF NOT EXISTS idx_refund_requests_user_id
  ON public.refund_requests(user_id);

-- Create index on payment_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_refund_requests_payment_id
  ON public.refund_requests(payment_id);

-- Create index on course_id for faster queries
CREATE INDEX IF NOT EXISTS idx_refund_requests_course_id
  ON public.refund_requests(course_id);

-- Create index on event_id for faster queries
CREATE INDEX IF NOT EXISTS idx_refund_requests_event_id
  ON public.refund_requests(event_id);

-- Create index on status for filtering refund requests
CREATE INDEX IF NOT EXISTS idx_refund_requests_status
  ON public.refund_requests(status);

-- Create index on created_at for sorting
CREATE INDEX IF NOT EXISTS idx_refund_requests_created_at
  ON public.refund_requests(created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.refund_requests ENABLE ROW LEVEL SECURITY;

-- Create policy: Users can view their own refund requests
CREATE POLICY "Users can view their own refund requests"
  ON public.refund_requests
  FOR SELECT
  USING (auth.uid() = user_id);

-- Create policy: Users can insert their own refund requests
CREATE POLICY "Users can insert their own refund requests"
  ON public.refund_requests
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Create trigger to update updated_at timestamp
CREATE TRIGGER set_updated_at_refund_requests
  BEFORE UPDATE ON public.refund_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();
