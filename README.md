# NMYSG PWA

A Progressive Web Application built with React, Tailwind CSS, and Supabase Auth.

## Features

- 🔐 **Supabase Authentication** - Sign up, sign in, and account management
- 🌓 **Dark/Light Mode** - System-aware theme switching
- 📱 **PWA Support** - Installable app with offline capabilities
- ⚡ **Optimized Builds** - Tree-shaking, code splitting, and minimal bundle size
- 🎨 **Tailwind CSS** - Modern, responsive design system
- 🚀 **Vercel Ready** - Configured for easy deployment

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- A Supabase account and project

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd site
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

4. Add your Supabase credentials to `.env`:
```
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

You can find these values in your Supabase project settings: https://app.supabase.com/project/_/settings/api

### Development

Run the development server:
```bash
npm run dev
```

The app will be available at `http://localhost:5173`

### Building for Production

Create an optimized production build:
```bash
npm run build
```

Preview the production build:
```bash
npm run preview
```

## Project Structure

```
site/
├── api/                 # Vercel serverless functions
│   └── update-user-email.js
├── src/
│   ├── components/       # React components
│   ├── contexts/         # React contexts (Auth, Theme)
│   ├── lib/             # Utilities and Supabase client
│   ├── App.jsx          # Main app component
│   └── main.jsx         # Entry point
├── public/              # Static assets and PWA files
├── vite.config.js       # Vite configuration
├── tailwind.config.js   # Tailwind CSS configuration
└── vercel.json          # Vercel deployment configuration
```

## Deployment

### Vercel

1. Push your code to GitHub
2. Import your repository in Vercel
3. Add environment variables in Vercel dashboard (see below)
4. Deploy!

The `vercel.json` file is already configured for optimal deployment with serverless functions support.

**For detailed Vercel setup instructions, see [VERCEL_SETUP.md](./VERCEL_SETUP.md)**

### Local Development with Serverless Functions

To test API routes locally:

```bash
npm run dev:vercel
```

This uses Vercel CLI to run both the frontend and serverless functions locally.

## Environment Variables

### Frontend (Client-side)
| Variable | Description |
|----------|-------------|
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase anonymous/public key |

### Backend (Serverless Functions)
| Variable | Description |
|----------|-------------|
| `SUPABASE_URL` | Your Supabase project URL (same as VITE_SUPABASE_URL) |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase service role key (⚠️ **SECRET** - server-side only) |
| `RESEND_API_KEY` | Your Resend API key for sending emails (⚠️ **SECRET** - server-side only) |
| `VITE_SITE_URL` | Your site URL for password reset links (e.g., `https://nmysg-v1.vercel.app/`) |
| `SENDER_EMAIL` | Email address to send password reset emails from (e.g., `support@nevermissyourshotgold.com`) |

**Note:** The service role key and Resend API key should NEVER be exposed to the client. They're only used in serverless functions.

## API Endpoints

### `/api/update-user-email`
Serverless function to update user email in `auth.users` table.

- **Method:** POST
- **Headers:**
  - `Content-Type: application/json`
  - `Authorization: Bearer <user-access-token>`
- **Body:**
  ```json
  {
    "userId": "user-uuid",
    "email": "new.email@example.com",
    "emailConfirm": true
  }
  ```

## License

MIT
