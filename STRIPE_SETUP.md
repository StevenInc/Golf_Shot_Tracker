# Stripe Payment Integration Setup Guide

This guide will help you set up Stripe payment processing for the NMYSG application.

## Prerequisites

1. A Stripe account (sign up at https://stripe.com)
2. Your Stripe API keys (available in Stripe Dashboard → Developers → API keys)

## Setup Steps

### 1. Get Your Stripe API Keys

1. Log in to your [Stripe Dashboard](https://dashboard.stripe.com)
2. Navigate to **Developers** → **API keys**
3. You'll need two keys:
   - **Publishable key** (starts with `pk_`) - Used in the frontend
   - **Secret key** (starts with `sk_`) - Used in serverless functions (⚠️ **SECRET** - never expose to client)

### 2. Environment Variables

Add the following environment variables to your Vercel project:

#### Frontend (Client-side)
- `VITE_STRIPE_PUBLISHABLE_KEY` - Your Stripe publishable key (starts with `pk_`)

#### Backend (Serverless Functions)
- `STRIPE_SECRET_KEY` - Your Stripe secret key (starts with `sk_`) ⚠️ **SECRET**

### 3. Local Development Setup

For local development, create a `.env` file in the project root:

```env
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
```

**Note:** Use test keys (`pk_test_` and `sk_test_`) for development. Never commit your `.env` file to version control.

### 4. Vercel Deployment

1. Go to your Vercel project dashboard
2. Navigate to **Settings** → **Environment Variables**
3. Add the following variables:

   **For Production:**
   - `VITE_STRIPE_PUBLISHABLE_KEY` = `pk_live_...` (your live publishable key)
   - `STRIPE_SECRET_KEY` = `sk_live_...` (your live secret key)

   **For Preview/Development:**
   - `VITE_STRIPE_PUBLISHABLE_KEY` = `pk_test_...` (your test publishable key)
   - `STRIPE_SECRET_KEY` = `sk_test_...` (your test secret key)

4. Redeploy your application after adding the environment variables

## Testing

### Test Cards

Stripe provides test card numbers for testing payments:

- **Success:** `4242 4242 4242 4242`
- **Decline:** `4000 0000 0000 0002`
- **Requires Authentication:** `4000 0025 0000 3155`

Use any future expiry date, any 3-digit CVC, and any postal code.

### Testing Flow

1. Navigate to `/payments` page
2. Select a payment plan (for membership) or complete event registration
3. Enter test card details
4. Complete the payment
5. Verify payment is recorded in your Stripe Dashboard

## Payment Flow

1. **User selects payment plan/event** → Frontend displays payment form
2. **Payment form loads** → Creates payment intent via `/api/create-payment-intent`
3. **User enters card details** → Stripe Elements handles secure card input
4. **User submits payment** → Frontend confirms payment with Stripe
5. **Payment succeeds** → Backend confirms and records payment via `/api/confirm-payment`
6. **User redirected** → To confirmation page or dashboard

## API Endpoints

### `/api/create-payment-intent`

Creates a Stripe payment intent for processing payments.

- **Method:** POST
- **Body:**
  ```json
  {
    "amount": 99.99,
    "currency": "usd",
    "metadata": {
      "paymentType": "membership" | "event",
      "planId": "annual",
      "eventId": "...",
      "courseId": "..."
    }
  }
  ```
- **Response:**
  ```json
  {
    "clientSecret": "pi_...",
    "paymentIntentId": "pi_..."
  }
  ```

### `/api/confirm-payment`

Confirms a payment and records it in the database.

- **Method:** POST
- **Body:**
  ```json
  {
    "paymentIntentId": "pi_...",
    "userId": "...",
    "paymentType": "membership" | "event",
    "planId": "...",
    "planName": "...",
    "amount": 99.99
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "paymentIntentId": "pi_...",
    "status": "succeeded",
    "message": "Payment confirmed and recorded"
  }
  ```

## Security Notes

- ✅ The publishable key is safe to use in frontend code (it's public)
- ⚠️ The secret key should NEVER be exposed to the client
- ⚠️ Always use HTTPS in production
- ⚠️ Never commit your `.env` file to version control
- ✅ Payment processing is handled securely by Stripe
- ✅ Card details never touch your server (handled by Stripe Elements)

## Troubleshooting

### "Stripe not loaded" Error

- Check that `VITE_STRIPE_PUBLISHABLE_KEY` is set correctly
- Verify the key starts with `pk_` (publishable key)
- Check browser console for errors

### "Failed to create payment intent" Error

- Check that `STRIPE_SECRET_KEY` is set in Vercel environment variables
- Verify the key starts with `sk_` (secret key)
- Check Vercel function logs for detailed error messages

### Payment Not Recording in Database

- Check Vercel function logs for errors
- Verify Supabase credentials are set correctly
- Check that database tables exist (`payments`, `payment_history`, `event_registrations`, `user_profile`)

## Going Live

When you're ready to accept real payments:

1. Complete Stripe account verification
2. Switch from test keys to live keys in Vercel environment variables
3. Test with a small real transaction first
4. Monitor your Stripe Dashboard for transactions

## Support

For Stripe-specific issues, refer to:
- [Stripe Documentation](https://stripe.com/docs)
- [Stripe API Reference](https://stripe.com/docs/api)
- [Stripe Support](https://support.stripe.com)
