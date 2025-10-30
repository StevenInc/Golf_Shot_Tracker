import { createClient } from '@supabase/supabase-js'

/**
 * Vercel serverless function to update user email in auth.users table
 * This uses the service role key to access admin functions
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
    console.log('Received request to update user email')
    const { userId, email, emailConfirm = true } = req.body

    console.log('Request body:', { userId, email, emailConfirm })

    // Validate input
    if (!userId || !email) {
      console.error('Missing required fields:', { userId: !!userId, email: !!email })
      return res.status(400).json({ error: 'userId and email are required' })
    }

    // Get service role key from environment variables
    // Use VITE_SUPABASE_URL if available (already set in your Vercel project)
    const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    console.log('Environment check:', {
      hasSupabaseUrl: !!supabaseUrl,
      hasServiceKey: !!supabaseServiceKey,
      supabaseUrl: supabaseUrl ? `${supabaseUrl.substring(0, 20)}...` : 'missing',
    })

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('Missing Supabase environment variables')
      return res.status(500).json({
        error: 'Server configuration error: Missing VITE_SUPABASE_URL (or SUPABASE_URL) or SUPABASE_SERVICE_ROLE_KEY. Please add SUPABASE_SERVICE_ROLE_KEY to your Vercel environment variables.'
      })
    }

    // Create admin client with service role key
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    // Verify the user making the request has a valid session
    // Get the authorization token from the request
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    const token = authHeader.replace('Bearer ', '')

    // Verify the token and get the user
    console.log('Verifying authentication token...')
    const { data: { user: requestingUser }, error: authError } = await supabaseAdmin.auth.getUser(token)

    if (authError || !requestingUser) {
      console.error('Authentication failed:', authError?.message || 'No user returned')
      return res.status(401).json({ error: authError?.message || 'Invalid authentication token' })
    }

    console.log('User authenticated:', requestingUser.id)

    // Verify the requesting user is updating their own email
    if (requestingUser.id !== userId) {
      console.error('User ID mismatch:', { requestingUserId: requestingUser.id, providedUserId: userId })
      return res.status(403).json({ error: 'Forbidden: You can only update your own email' })
    }

    // Update the user's email using admin API
    console.log('Updating user email using admin API...', { userId, email: email.trim(), emailConfirm })
    const { data, error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
      email: email.trim(),
      email_confirm: emailConfirm,
    })

    if (error) {
      console.error('Error updating user email:', error)
      console.error('Error details:', JSON.stringify(error, null, 2))
      return res.status(400).json({ error: error.message || 'Failed to update email' })
    }

    console.log('Email updated successfully:', data?.user?.email)
    return res.status(200).json({ data, message: 'Email updated successfully' })
  } catch (error) {
    console.error('Unexpected error:', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
}
