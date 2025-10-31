# Project Template

A complete React + Vite + Supabase authentication template with:
- ✅ Email & Phone authentication
- ✅ Password reset flow
- ✅ Dark/Light theme
- ✅ PWA support
- ✅ Vercel deployment ready

## Using This Template

### Method 1: GitHub Template (Recommended)
1. Click "Use this template" on GitHub
2. Create new repository
3. Clone and follow setup steps

### Method 2: Local Copy
```bash
# Copy the project
cp -r /path/to/this/project /path/to/new-project
cd /path/to/new-project

# Clean git history (optional)
rm -rf .git
git init

# Run setup script
./scripts/setup-template.sh
```

## Quick Setup

1. **Run the setup script:**
   ```bash
   ./scripts/setup-template.sh
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your credentials
   ```

3. **Install dependencies:**
   ```bash
   npm install
   ```

4. **Set up Supabase:**
   - Create new Supabase project
   - Run migrations from `supabase/migrations/`
   - Add credentials to `.env`

5. **Test locally:**
   ```bash
   npm run dev
   ```

## Customization Checklist

- [ ] Update project name (run setup script or search/replace "NMYSG")
- [ ] Configure Supabase project
- [ ] Set up Resend account and verify sender email
- [ ] Update all environment variables
- [ ] Customize branding (colors, logos, etc.)
- [ ] Run Supabase migrations
- [ ] Configure Vercel deployment

## Files to Customize

- `package.json` - Project name
- `index.html` - Title and meta tags
- `public/manifest.webmanifest` - PWA metadata
- `src/App.jsx` - Project name in headers
- `src/components/Header.jsx` - Project name in navigation
- `.env` - All configuration variables

For detailed instructions, see `TEMPLATE_SETUP.md`
