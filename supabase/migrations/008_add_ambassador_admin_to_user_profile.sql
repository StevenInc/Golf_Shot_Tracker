-- Add isAmbassador and isAdmin columns to user_profile table
ALTER TABLE public.user_profile
ADD COLUMN IF NOT EXISTS isAmbassador BOOLEAN DEFAULT false NOT NULL;

ALTER TABLE public.user_profile
ADD COLUMN IF NOT EXISTS isAdmin BOOLEAN DEFAULT false NOT NULL;

-- Add comments to explain the columns
COMMENT ON COLUMN public.user_profile.isAmbassador IS 'Indicates if the user is an ambassador';
COMMENT ON COLUMN public.user_profile.isAdmin IS 'Indicates if the user is an admin';
