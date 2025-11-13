-- Add selfie_image_url column to user_profile table
ALTER TABLE public.user_profile
ADD COLUMN IF NOT EXISTS selfie_image_url TEXT;

-- Add comment to explain the column
COMMENT ON COLUMN public.user_profile.selfie_image_url IS 'URL reference to the user''s profile selfie photo stored in Supabase storage';
