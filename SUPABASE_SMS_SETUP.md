# Supabase SMS OTP Setup Guide

This guide will help you set up SMS OTP authentication using Supabase with Twilio.

## Step 1: Enable Phone Authentication in Supabase

1. Go to your Supabase dashboard: https://app.supabase.com
2. Select your project
3. Navigate to **Authentication** → **Providers**
4. Find **Phone** provider and click to expand
5. Enable the Phone provider by toggling it on
6. Save the changes

## Step 2: Set Up Twilio Account

### Option A: Use Twilio (Recommended for Production)

1. **Sign up for Twilio**: https://www.twilio.com/try-twilio
   - You can start with a free trial account with $15.50 in credits

2. **Get Your Twilio Credentials**:
   - Account SID
   - Auth Token
   - Phone Number (Twilio provides a trial number)

3. **Add Twilio to Supabase**:
   - In Supabase dashboard: **Settings** → **Auth** → **Phone Auth**
   - Select "Twilio" as your SMS provider
   - Enter your Twilio credentials:
     - **Twilio Account SID**
     - **Twilio Auth Token**
     - **Twilio Phone Number** (in E.164 format, e.g., +1234567890)

### Option B: Use Supabase's Built-in SMS (Limited)

Supabase provides a built-in SMS service for testing, but it has limitations:
- Only works with certain phone numbers
- Not recommended for production
- Requires verification of phone numbers in Supabase dashboard

## Step 3: Configure Phone Auth Settings

In Supabase dashboard:

1. Go to **Authentication** → **URL Configuration**
2. Set **Site URL**:
   - Development: `http://localhost:5173`
   - Production: Your Vercel deployment URL
3. Set **Redirect URLs** to include your production URL

4. Go to **Authentication** → **Phone Auth**:
   - Configure message template (optional)
   - Set OTP expiration time (default: 60 seconds)
   - Configure rate limiting if needed

## Step 4: Phone Number Format

Your app expects phone numbers in E.164 format:
- ✅ **Correct**: `+1234567890`, `+441234567890`
- ❌ **Incorrect**: `1234567890`, `(123) 456-7890`

The app will automatically prepend `+` if not present, but users should include their country code.

**Common Country Codes**:
- US/Canada: `+1`
- UK: `+44`
- Australia: `+61`
- India: `+91`

## Step 5: Test the Setup

### Development Testing

1. Start your dev server:
   ```bash
   npm run dev
   ```

2. Try signing up with a phone number:
   - Use your real phone number for testing
   - Include country code (e.g., `+1` for US)
   - Enter a password
   - Submit to receive OTP via SMS

3. Check your phone for the OTP code

4. Enter the 6-digit code to complete signup

### Troubleshooting

**Twilio Error 21211: "Invalid 'To' Phone Number"**
- ⚠️ **Most Common Cause**: Phone number is not in proper E.164 format
- **Solution**:
  - Phone numbers MUST include country code with + sign
  - Format: `+[country code][number]` (e.g., `+12345678901`)
  - Remove spaces, dashes, parentheses, and other formatting
  - US/Canada: `+1` + 10 digits = `+12345678901`
  - UK: `+44` + rest of number = `+441234567890`
- The app now auto-formats phone numbers and validates them before sending to Twilio
- Check Twilio Error Logs (Monitor → Logs → Errors) to see the exact phone number that failed

**"Failed to send SMS" or "SMS provider not configured"**
- Verify Twilio credentials are correct in Supabase
- Check that Phone provider is enabled
- Ensure Twilio account has sufficient credits

**"Invalid phone number" (in app)**
- Phone numbers must be in E.164 format with country code
- The app will now auto-format and validate before submission
- Example: `+12345678901` (correct) vs `1234567890` (incorrect)

**OTP not received**
- Check spam/junk folder in messages
- Verify phone number format is correct
- Check Twilio logs in Supabase dashboard (if available)
- Try resending the code

**"OTP expired" or "Invalid OTP"**
- OTP codes expire after 60 seconds (configurable)
- Make sure you're using the most recently sent code
- Try requesting a new code

## Step 6: Production Deployment

When deploying to Vercel:

1. The environment variables (`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`) are already configured for production
2. Make sure your Supabase project's **Site URL** includes your production domain
3. Update **Redirect URLs** in Supabase to include your production URL
4. Test signup and login flows on production

## Phone Number Storage

Supabase automatically:
- Stores phone numbers in the user's profile
- Validates phone numbers before sending OTP
- Associates the phone number with the user account
- Uses phone number for authentication

## Security Considerations

- ✅ Phone numbers are stored securely in Supabase
- ✅ OTP codes expire after a set time (default: 60 seconds)
- ✅ Rate limiting prevents abuse
- ✅ The `anon` key is safe for frontend use
- ⚠️ Never expose your Twilio Auth Token or Supabase service_role key

## Cost Considerations

- **Twilio Trial**: Free $15.50 credit to start
- **Twilio Pricing**: ~$0.0075 per SMS (varies by country)
- **Supabase**: Free tier includes generous limits
- Monitor usage in your Twilio dashboard

## Additional Resources

- [Supabase Phone Auth Docs](https://supabase.com/docs/guides/auth/phone-login)
- [Twilio SMS API Docs](https://www.twilio.com/docs/sms)
- [Twilio Pricing](https://www.twilio.com/sms/pricing)
