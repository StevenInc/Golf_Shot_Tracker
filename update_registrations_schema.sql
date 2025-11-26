-- Add columns to event_registrations table
ALTER TABLE event_registrations 
ADD COLUMN IF NOT EXISTS video_url TEXT,
ADD COLUMN IF NOT EXISTS image1_url TEXT,
ADD COLUMN IF NOT EXISTS image2_url TEXT;

-- Create a new storage bucket for event uploads if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('event_uploads', 'event_uploads', true)
ON CONFLICT (id) DO NOTHING;

-- Set up RLS policies for the storage bucket
-- Allow public read access
CREATE POLICY "Public Access"
ON storage.objects FOR SELECT
USING ( bucket_id = 'event_uploads' );

-- Allow authenticated users to upload files
CREATE POLICY "Authenticated users can upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK ( bucket_id = 'event_uploads' );

-- Allow authenticated users to update their own files (optional, but good for re-uploads)
CREATE POLICY "Authenticated users can update"
ON storage.objects FOR UPDATE
TO authenticated
USING ( bucket_id = 'event_uploads' );
