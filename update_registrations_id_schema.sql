-- Create a sequence starting at 1000
CREATE SEQUENCE IF NOT EXISTS event_registration_friendly_id_seq START 1000;

-- Add friendly_id column to event_registrations table
ALTER TABLE event_registrations 
ADD COLUMN IF NOT EXISTS friendly_id BIGINT DEFAULT nextval('event_registration_friendly_id_seq');

-- Optional: If you want to ensure it's unique
ALTER TABLE event_registrations 
ADD CONSTRAINT event_registrations_friendly_id_key UNIQUE (friendly_id);

-- Backfill existing records if they have null friendly_id (safe to run even if column is new)
UPDATE event_registrations 
SET friendly_id = nextval('event_registration_friendly_id_seq') 
WHERE friendly_id IS NULL;
