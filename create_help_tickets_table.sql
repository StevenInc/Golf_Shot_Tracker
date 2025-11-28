-- Create help_tickets table
CREATE TABLE IF NOT EXISTS public.help_tickets (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    phone_number TEXT,
    name TEXT CHECK (char_length(name) <= 50),
    problem TEXT CHECK (char_length(problem) <= 10000),
    is_open BOOLEAN DEFAULT true,
    closed_by UUID REFERENCES auth.users(id),
    closed_at TIMESTAMP WITH TIME ZONE
);

-- Enable Row Level Security
ALTER TABLE public.help_tickets ENABLE ROW LEVEL SECURITY;

-- Drop existing policy if it exists
DROP POLICY IF EXISTS "Enable insert for everyone" ON public.help_tickets;

-- Create policies
-- Allow anyone to insert (public submission) - using anon role
CREATE POLICY "Enable insert for everyone" ON public.help_tickets
    FOR INSERT 
    TO anon, authenticated
    WITH CHECK (true);

-- Allow authenticated users to view all tickets (for admin/support dashboard)
CREATE POLICY "Enable read for authenticated users" ON public.help_tickets
    FOR SELECT
    TO authenticated
    USING (true);
