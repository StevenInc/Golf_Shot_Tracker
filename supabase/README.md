# Supabase Migrations

## Running the Migration

To create the `user_profile` table in your Supabase database:

### Option 1: Using Supabase Dashboard (Recommended)

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor** in the left sidebar
3. Click **New Query**
4. Open the file `supabase/migrations/001_create_user_profile.sql`
5. Copy the entire contents of the file
6. Paste it into the SQL Editor
7. Click **Run** to execute the migration

### Option 2: Using Supabase CLI

If you have the Supabase CLI installed:

```bash
# Link your project (if not already linked)
supabase link --project-ref your-project-ref

# Push migrations
supabase db push
```

## What This Migration Does

1. **Creates `user_profile` table** with the following columns:
   - `id` (UUID, primary key, references auth.users)
   - `first_name` (TEXT, nullable)
   - `last_name` (TEXT, nullable)
   - `nick_name` (TEXT, nullable)
   - `email` (TEXT, nullable)
   - `phone` (TEXT, required)
   - `created_at` (TIMESTAMP)
   - `updated_at` (TIMESTAMP)

2. **Enables Row Level Security (RLS)** to ensure users can only access their own profile

3. **Creates RLS policies**:
   - Users can view their own profile
   - Users can insert their own profile
   - Users can update their own profile

4. **Creates triggers**:
   - Automatically updates `updated_at` timestamp on profile updates
   - Automatically creates a profile row when a new user signs up (with phone number)

## Notes

- The trigger will automatically create a profile entry when a user signs up
- The `first_name`, `last_name`, `nick_name`, and `email` fields are nullable initially
- Users will fill in these fields when they complete their profile setup
- The phone number is automatically populated from the auth.users table
