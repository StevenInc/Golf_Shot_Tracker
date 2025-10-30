# Supabase Setup Guide

## Step 1: Create a Supabase Project

1. Go to https://app.supabase.com
2. Sign up or log in to your account
3. Click "New Project"
4. Fill in:
   - **Name**: Your project name (e.g., "NMYSG")
   - **Database Password**: Choose a strong password (save it!)
   - **Region**: Choose the closest region
   - **Pricing Plan**: Start with Free tier
5. Click "Create new project" (this takes a few minutes)

## Step 2: Get Your API Keys

1. Once your project is ready, go to **Settings** (gear icon in sidebar)
2. Click on **API** in the settings menu
3. You'll see two important values:

### Project URL
- This is your `VITE_SUPABASE_URL`
- Looks like: `https://xxxxxxxxxxxxx.supabase.co`

### anon/public key
- This is your `VITE_SUPABASE_ANON_KEY`
- Long string of characters starting with `eyJ...`

## Step 3: Update Your .env File

Open the `.env` file in the root of your project and replace the placeholder values:

```env
VITE_SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## Step 4: Enable Email Authentication (Required for Sign Up)

1. In Supabase dashboard, go to **Authentication** → **Providers**
2. Make sure **Email** provider is enabled (it should be by default)
3. Optionally configure **Site URL** in Authentication → URL Configuration:
   - For development: `http://localhost:5173`
   - For production: Your Vercel deployment URL

## Step 5: Test Your Setup

1. Start your development server:
   ```bash
   npm run dev
   ```

2. Open http://localhost:5173

3. Try signing up with a new account - you should receive a confirmation email!

## Security Notes

- ✅ The `.env` file is already in `.gitignore` - your secrets won't be committed
- ✅ The `anon` key is safe to use in frontend code (it's public)
- ⚠️ Never commit your `.env` file or share your `service_role` key
- ⚠️ For production, add these environment variables in Vercel's dashboard

## Troubleshooting

**Error: "Missing Supabase environment variables"**
- Make sure `.env` file exists in the project root
- Check that variable names start with `VITE_`
- Restart your dev server after changing `.env`

**Authentication not working?**
- Verify your Supabase URL and anon key are correct
- Check that Email provider is enabled in Supabase dashboard
- Look at browser console for error messages
