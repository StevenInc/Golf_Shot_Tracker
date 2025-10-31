# Project Template Setup Guide

This document explains how to use this project as a template for new projects.

## Quick Start

### Option 1: GitHub Template Repository (Recommended)

1. **Create a template repository on GitHub:**
   - Go to your GitHub repository settings
   - Enable "Template repository" checkbox
   - This allows others to use "Use this template" button

2. **Create a new project from template:**
   - Click "Use this template" button on GitHub
   - Create a new repository
   - Clone the new repository

### Option 2: Local Copy

1. **Clone or copy this project:**
   ```bash
   # Option A: Clone and rename
   git clone <this-repo-url> new-project-name
   cd new-project-name

   # Option B: Copy directory
   cp -r /path/to/NMYSG/site /path/to/new-project-name
   cd new-project-name
   ```

2. **Clean up Git history (if starting fresh):**
   ```bash
   rm -rf .git
   git init
   git add .
   git commit -m "Initial commit from template"
   ```

## Customization Checklist

After duplicating, you need to customize the following:

### 1. Project Name & Branding

**Files to update:**
- `package.json` - Change `name` field
- `index.html` - Update title and meta tags
- `public/manifest.webmanifest` - Update app name and description
- `src/App.jsx` - Replace "NMYSG" with your project name (3 occurrences)
- `src/components/Header.jsx` - Replace "NMYSG" with your project name

**Search and replace:**
```bash
# Replace NMYSG with YourProjectName
find . -type f \( -name "*.js" -o -name "*.jsx" -o -name "*.html" -o -name "*.json" -o -name "*.md" \) \
  -not -path "./node_modules/*" \
  -not -path "./.git/*" \
  -not -path "./dist/*" \
  -exec sed -i '' 's/NMYSG/YourProjectName/g' {} +
```

### 2. Environment Variables

1. **Create `.env` file from template:**
   ```bash
   cp .env.example .env
   ```

2. **Update environment variables:**
   - `VITE_SUPABASE_URL` - Your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` - Your Supabase anonymous key
   - `RESEND_API_KEY` - Your Resend API key
   - `VITE_SITE_URL` - Your production URL
   - `SENDER_EMAIL` - Email address for password resets
   - `SUPABASE_SERVICE_ROLE_KEY` - Your Supabase service role key (server-side only)

### 3. Supabase Setup

1. **Create a new Supabase project**
2. **Run migrations:**
   - Execute `supabase/migrations/001_create_user_profile.sql`
   - Execute `supabase/migrations/002_create_password_reset_tokens.sql`

3. **Update environment variables** with new Supabase credentials

### 4. Email Configuration

1. **Set up Resend account** (or use another email service)
2. **Verify your sender domain/email** in Resend dashboard
3. **Update `SENDER_EMAIL`** in `.env`

### 5. Database Customization

If you need custom fields, modify:
- `supabase/migrations/001_create_user_profile.sql` - Add custom columns
- `src/components/ProfileForm.jsx` - Add form fields
- `src/contexts/AuthContext.jsx` - Update `updateProfile` function

### 6. Vercel Deployment

1. **Update `vercel.json`** if needed
2. **Add environment variables** in Vercel dashboard:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `SUPABASE_URL` (same as VITE_SUPABASE_URL)
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `RESEND_API_KEY`
   - `VITE_SITE_URL`
   - `SENDER_EMAIL`

### 7. Remove Template-Specific Files

- `TEMPLATE_SETUP.md` (this file) - optional
- `TROUBLESHOOTING.md` - update or remove
- Project-specific documentation files

## Automated Setup Script

You can create a setup script to automate some of these steps. See `scripts/setup-template.sh` if available.

## What's Included

This template includes:
- ✅ React + Vite setup
- ✅ Supabase authentication (email & phone)
- ✅ Password reset flow with Resend
- ✅ Dark/Light theme support
- ✅ PWA capabilities
- ✅ Tailwind CSS styling
- ✅ Protected routes
- ✅ User profile management
- ✅ Vercel serverless functions
- ✅ Database migrations

## Next Steps

1. Customize branding and project name
2. Set up Supabase project
3. Configure environment variables
4. Run migrations
5. Test authentication flow
6. Deploy to Vercel

## Support

For issues with this template, refer to:
- `SUPABASE_SETUP.md` - Supabase configuration
- `VERCEL_SETUP.md` - Deployment instructions
- `TROUBLESHOOTING.md` - Common issues and solutions
