# Troubleshooting Email Update in auth.users

If the email is not updating in the `auth.users` table, follow these steps:

## Step 1: Check Browser Console

1. Open your browser's Developer Tools (F12)
2. Go to the **Console** tab
3. Try updating your profile email
4. Look for console logs starting with:
   - "Email update check:"
   - "Calling API to update email..."
   - "API Response status:"
   - "API Response:"

These logs will show:
- Whether the email change is detected
- If the API is being called
- What response the API returns
- Any errors that occur

## Step 2: Check Vercel Function Logs

1. Go to your Vercel dashboard
2. Navigate to your project
3. Click on **Functions** tab
4. Find `api/update-user-email`
5. Check the logs for:
   - "Received request to update user email"
   - "Environment check:"
   - "Updating user email using admin API..."
   - "Email updated successfully:"

## Step 3: Verify Environment Variables

In your Vercel dashboard, ensure these are set:

✅ **Required Variables:**
- `SUPABASE_URL` - Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` - Your service role key (⚠️ SECRET)

**How to verify:**
1. Go to Vercel Dashboard → Your Project → Settings → Environment Variables
2. Check that `SUPABASE_SERVICE_ROLE_KEY` exists
3. Verify the value matches your Supabase service role key

**Where to get the service role key:**
- Supabase Dashboard → Settings → API → `service_role` key (not the `anon` key!)

## Step 4: Check Supabase Settings

### Disable "Secure Email Change"

1. Go to Supabase Dashboard
2. Navigate to **Authentication** → **Providers** → **Email**
3. Look for **"Secure email change"** setting
4. **Toggle it OFF** if enabled

**Why:** This setting requires confirmation from both old and new emails, which can prevent the update even with the Admin API.

## Step 5: Test the API Endpoint Directly

You can test the endpoint directly using curl or Postman:

```bash
curl -X POST https://your-project.vercel.app/api/update-user-email \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "userId": "your-user-id",
    "email": "test@example.com",
    "emailConfirm": true
  }'
```

**To get your access token:**
1. Log into your app
2. Open browser console
3. Run: `const { data } = await supabase.auth.getSession(); console.log(data.session.access_token)`

## Step 6: Common Issues

### Issue: "Server configuration error: Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY"

**Solution:**
- Add `SUPABASE_SERVICE_ROLE_KEY` to Vercel environment variables
- Redeploy after adding variables
- Variable names are case-sensitive

### Issue: "Invalid authentication token"

**Solution:**
- Ensure you're logged in when updating the profile
- Check that the session hasn't expired
- Try logging out and back in

### Issue: Email updates in user_profile but not auth.users

**Solution:**
- Check if the API is actually being called (see console logs)
- Verify environment variables are set correctly
- Check Vercel function logs for errors
- Disable "Secure email change" in Supabase settings

### Issue: API returns 404

**Solution:**
- Ensure the `api/` folder is in the project root (not in `src/`)
- Verify `vercel.json` includes the API rewrite rules
- Redeploy the project

### Issue: Works locally but not in production

**Solution:**
- Environment variables must be set in Vercel dashboard (not just `.env.local`)
- Ensure you're using `npm run dev:vercel` locally (not `npm run dev`)
- Check that the service role key is correctly set in Vercel

## Step 7: Verify the Update

After updating:
1. Go to Supabase Dashboard → Authentication → Users
2. Find your user
3. Check the email field in the `auth.users` table
4. The email should match what you entered in the profile form

## Still Not Working?

If none of the above works:

1. **Share the console logs** from Step 1
2. **Share the Vercel function logs** from Step 2
3. **Verify:**
   - Your Supabase project URL is correct
   - Service role key is the full key (starts with `eyJ...`)
   - The user ID matches between frontend and API call
   - No typos in environment variable names

## Debug Checklist

- [ ] Browser console shows "Email update check" log
- [ ] Browser console shows "Calling API to update email..."
- [ ] Browser console shows API response (status 200)
- [ ] Vercel function logs show "Received request to update user email"
- [ ] Vercel function logs show "Email updated successfully"
- [ ] `SUPABASE_SERVICE_ROLE_KEY` is set in Vercel
- [ ] "Secure email change" is disabled in Supabase
- [ ] User can see updated email after refreshing session
