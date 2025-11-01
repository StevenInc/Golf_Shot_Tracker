-- Create course table
CREATE TABLE IF NOT EXISTS public.course (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create events table
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.course(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create event_registrations table to store user registrations
CREATE TABLE IF NOT EXISTS public.event_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.course(id) ON DELETE CASCADE,
  nickname TEXT NOT NULL,
  selfie_image_url TEXT,
  payment_status TEXT DEFAULT 'pending',
  payment_intent_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  UNIQUE(user_id, event_id)
);

-- Enable Row Level Security
ALTER TABLE public.course ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;

-- Course policies: All authenticated users can read courses
CREATE POLICY "Users can view courses"
  ON public.course
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- Events policies: All authenticated users can read events
CREATE POLICY "Users can view events"
  ON public.events
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- Event registrations policies: Users can view their own registrations
CREATE POLICY "Users can view their own registrations"
  ON public.event_registrations
  FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own registrations
CREATE POLICY "Users can insert their own registrations"
  ON public.event_registrations
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own registrations
CREATE POLICY "Users can update their own registrations"
  ON public.event_registrations
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create triggers to update updated_at timestamp
CREATE TRIGGER set_updated_at_course
  BEFORE UPDATE ON public.course
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at_events
  BEFORE UPDATE ON public.events
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at_event_registrations
  BEFORE UPDATE ON public.event_registrations
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Create storage bucket for selfie images (if it doesn't exist)
INSERT INTO storage.buckets (id, name, public)
VALUES ('selfies', 'selfies', true)
ON CONFLICT (id) DO NOTHING;

-- Create storage policy: Users can upload their own images
-- Files should be stored with path format: {user_id}/{filename}
CREATE POLICY "Users can upload their own selfies"
  ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'selfies' AND
    auth.role() = 'authenticated' AND
    (string_to_array(name, '/'))[1] = auth.uid()::text
  );

-- Create storage policy: Users can view their own images
CREATE POLICY "Users can view their own selfies"
  ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'selfies' AND
    (string_to_array(name, '/'))[1] = auth.uid()::text
  );

-- Create storage policy: Public read access for selfies (optional - for NMYSG cameras)
CREATE POLICY "Public can read selfies"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'selfies');
