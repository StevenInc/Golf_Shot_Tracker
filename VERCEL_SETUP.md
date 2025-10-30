# Vercel Server Setup Guide

This guide will help you deploy your application to Vercel with serverless functions support.

## Prerequisites

1. A Vercel account (sign up at https://vercel.com)
2. Your project connected to a Git repository (GitHub, GitLab, or Bitbucket)

## Setup Steps

### 1. Install Vercel CLI (Optional - for local testing)

```bash
npm install -g vercel
```

### 2. Environment Variables

You need to add the following environment variables in your Vercel project:

#### In Vercel Dashboard:
1. Go to your project settings
2. Navigate to **Environment Variables**
3. Add the following variables:

```
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_anon_key
```

**Important Notes:**
- `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are used by serverless functions (server-side only)
- `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are used by the frontend (client-side)
- Get your keys from Supabase Dashboard → Settings → API

### 3. Deploy to Vercel

#### Option A: Via Vercel Dashboard (Recommended)
1. Go to https://vercel.com/new
2. Import your Git repository
3. Vercel will auto-detect your Vite project
4. Add environment variables in the setup wizard
5. Click **Deploy**

#### Option B: Via CLI
```bash
# Login to Vercel
vercel login

# Deploy (from project root)
vercel

# For production deployment
vercel --prod
```

### 4. Local Development with Serverless Functions

To test serverless functions locally:

```bash
# Install Vercel CLI globally (if not already installed)
npm install -g vercel

# Run local development server with API routes
npm run dev:vercel
```

This will:
- Serve your Vite app
- Enable serverless functions at `/api/*`
- Allow testing the email update API endpoint locally

### 5. API Endpoint

Once deployed, your serverless function will be available at:
```
https://your-project.vercel.app/api/update-user-email
```

## Project Structure

```
site/
├── api/                    # Serverless functions
│   └── update-user-email.js
├── src/                    # Frontend React app
├── vercel.json            # Vercel configuration
└── package.json
```

## How It Works

1. **Frontend** (`src/contexts/AuthContext.jsx`):
   - Calls `/api/update-user-email` when user updates their email
   - Sends authentication token in Authorization header

2. **Serverless Function** (`api/update-user-email.js`):
   - Receives request with user ID and new email
   - Validates authentication token
   - Uses Supabase Admin API to update email in `auth.users` table
   - Returns success/error response

## Security

- ✅ Service role key is only used server-side (never exposed to client)
- ✅ API endpoint validates user authentication
- ✅ Users can only update their own email
- ✅ CORS headers are configured

## Troubleshooting

### API Route Returns 404
- Ensure `api/` folder is in the project root (not in `src/`)
- Check that `vercel.json` has proper rewrites configuration

### Environment Variables Not Working
- Ensure variables are set in Vercel dashboard (not just `.env.local`)
- Redeploy after adding new environment variables
- Check variable names match exactly (case-sensitive)

### Local Development Issues
- Use `npm run dev:vercel` instead of `npm run dev` to test API routes
- Create `.env.local` file with `SUPABASE_SERVICE_ROLE_KEY` for local testing

## Additional Resources

- [Vercel Documentation](https://vercel.com/docs)
- [Vercel Serverless Functions](https://vercel.com/docs/functions)
- [Supabase Admin API](https://supabase.com/docs/reference/javascript/auth-admin-api)
