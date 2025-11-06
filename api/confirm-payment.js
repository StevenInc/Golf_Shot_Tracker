import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

/**
 * Vercel serverless function to confirm a Stripe payment and record it in the database
 */
export default async function handler(req, res) {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
    return res.status(200).end()
  }

  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')

  try {
    const {
      paymentIntentId,
      userId,
      paymentType, // 'membership' or 'event'
      planId,
      planName,
      amount,
      courseId,
      eventId,
      registrationId,
      eventName,
      courseName,
      eventPrice,
    } = req.body

    // Validate input
    if (!paymentIntentId || !userId) {
      return res.status(400).json({ error: 'paymentIntentId and userId are required' })
    }

    // Get Stripe secret key from environment variables
    const stripeSecretKey = process.env.STRIPE_SECRET_KEY

    if (!stripeSecretKey) {
      console.error('Missing STRIPE_SECRET_KEY environment variable')
      return res.status(500).json({
        error: 'Server configuration error: Missing STRIPE_SECRET_KEY',
      })
    }

    // Initialize Stripe
    const stripe = new Stripe(stripeSecretKey)

    // Retrieve payment intent to verify status
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId)

    if (paymentIntent.status !== 'succeeded') {
      return res.status(400).json({
        error: `Payment not completed. Status: ${paymentIntent.status}`,
        status: paymentIntent.status,
      })
    }

    // Get Supabase credentials
    const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('Missing Supabase environment variables')
      return res.status(500).json({
        error: 'Server configuration error: Missing Supabase credentials',
      })
    }

    // Create admin client
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    // Record payment based on type
    if (paymentType === 'membership') {
      // Update user profile membership status
      try {
        await supabaseAdmin
          .from('user_profile')
          .update({
            membership_status: 'active',
            membership_plan: planId,
            membership_start_date: new Date().toISOString(),
          })
          .eq('id', userId)
      } catch (err) {
        console.log('Could not update membership status - column may not exist:', err.message)
      }

      // Record payment in payments table
      try {
        await supabaseAdmin
          .from('payments')
          .insert({
            user_id: userId,
            plan_id: planId,
            plan_name: planName,
            amount: amount,
            payment_method: 'card',
            payment_intent_id: paymentIntentId,
            status: 'paid',
            created_at: new Date().toISOString(),
          })
      } catch (err) {
        console.log('Could not record payment - table may not exist:', err.message)
      }
    } else if (paymentType === 'event') {
      // Update event registration status
      if (registrationId) {
        try {
          await supabaseAdmin
            .from('event_registrations')
            .update({
              payment_status: 'paid',
              payment_intent_id: paymentIntentId,
              updated_at: new Date().toISOString(),
            })
            .eq('id', registrationId)
        } catch (err) {
          console.log('Could not update registration:', err.message)
        }
      }

      // Insert payment history record
      if (courseId && eventId) {
        try {
          await supabaseAdmin
            .from('payment_history')
            .insert({
              user_id: userId,
              course_id: courseId,
              event_id: eventId,
              payment_intent_id: paymentIntentId,
              amount_paid: eventPrice || amount,
              payment_date: new Date().toISOString(),
            })
        } catch (err) {
          console.log('Could not create payment history:', err.message)
        }
      }
    }

    return res.status(200).json({
      success: true,
      paymentIntentId,
      status: paymentIntent.status,
      message: 'Payment confirmed and recorded',
    })
  } catch (error) {
    console.error('Error confirming payment:', error)
    return res.status(500).json({
      error: error.message || 'Failed to confirm payment',
    })
  }
}
