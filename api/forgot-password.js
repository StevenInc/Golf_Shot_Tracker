import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import crypto from 'crypto'

/**
 * Vercel serverless function to handle forgot password requests
 * Checks if email exists in auth.users and sends password reset email
 */
export default async function handler(req, res) {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
    return res.status(200).end()
  }

  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  try {
    let { phone } = req.body

    // Validate input
    if (!phone || !phone.trim()) {
      return res.status(400).json({ error: 'Phone number is required' })
    }

    // Sanitize phone number (remove non-digits)
    let cleanPhone = phone.replace(/\D/g, '')

    // Format to match database (digits only, with country code)
    // If 10 digits, assume US and add 1
    if (cleanPhone.length === 10) {
      phone = '1' + cleanPhone
    } else {
      // Otherwise use the cleaned number
      phone = cleanPhone
    }

    // Get environment variables
    const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    const resendApiKey = process.env.RESEND_API_KEY
    const siteUrl = process.env.VITE_SITE_URL || process.env.SITE_URL || 'http://localhost:5173'
    const senderEmail = process.env.SENDER_EMAIL || 'support@nevermissyurshotgolf.com'

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('Missing Supabase environment variables')
      return res.status(500).json({
        error: 'Server configuration error'
      })
    }

    if (!resendApiKey) {
      console.error('Missing RESEND_API_KEY environment variable')
      return res.status(500).json({
        error: 'Server configuration error: Missing RESEND_API_KEY'
      })
    }

    // Create admin client with service role key
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    // Check if user with this phone exists in public.user_profile
    const { data: userProfile, error: profileError } = await supabaseAdmin
      .from('user_profile')
      .select('id, email')
      .eq('phone', phone.trim())
      .single()

    console.log('User profile lookup result:', { userProfile, profileError, phone: phone.trim() })

    if (profileError && profileError.code !== 'PGRST116') {
      console.error('Error checking user profile:', profileError)
      return res.status(500).json({ error: 'Error checking user' })
    }

    console.error('Resend API response missing email ID:', userProfile)

    // Always return success to prevent phone enumeration (though we return masked email on success, so this is a bit moot but good practice for not found)
    if (!userProfile || !userProfile.email) {
      return res.status(200).json({
        message: 'If an account with that phone number exists, a password reset link has been sent.',
        debug: {
          userFound: !!userProfile,
          hasEmail: !!userProfile?.email,
          searchedPhone: phone
        }
      })
    }

    const email = userProfile.email
    const userId = userProfile.id

    // Get user by ID directly from auth.users
    const { data: userData, error: userError } = await supabaseAdmin.auth.admin.getUserById(userId)

    if (userError) {
      console.error('Error getting user by ID:', userError)
      // If user not found in auth but exists in profile, we still can't reset password
      return res.status(200).json({
        message: 'If an account with that phone number exists, a password reset link has been sent.',
        debug: {
          userFound: true,
          hasEmail: true,
          authUserFound: false,
          searchedPhone: phone,
          profileEmail: email,
          error: userError.message
        }
      })
    }

    const user = userData.user

    if (!user) {
      // This shouldn't happen if no error returned, but handle it
      return res.status(200).json({
        message: 'If an account with that phone number exists, a password reset link has been sent.',
        debug: {
          userFound: true,
          hasEmail: true,
          authUserFound: false,
          searchedPhone: phone,
          profileEmail: email
        }
      })
    }

    // Generate secure token
    const resetToken = crypto.randomBytes(32).toString('hex')
    const expiresAt = new Date()
    expiresAt.setHours(expiresAt.getHours() + 1) // Token expires in 1 hour

    // Store token in database
    const { error: tokenError } = await supabaseAdmin
      .from('password_reset_tokens')
      .insert({
        user_id: user.id,
        token: resetToken,
        expires_at: expiresAt.toISOString(),
        used: false,
      })

    if (tokenError) {
      console.error('Error storing reset token:', tokenError)
      return res.status(500).json({ error: 'Error generating reset token' })
    }

    // Send email using Resend
    const resetUrl = `${siteUrl}/reset-password?token=${resetToken}`

    const resend = new Resend(resendApiKey)

    console.log('Attempting to send password reset email:', {
      from: senderEmail,
      to: email.trim(),
      siteUrl,
      hasApiKey: !!resendApiKey,
    })

    try {
      const emailResponse = await resend.emails.send({
        from: `NMYSG <${senderEmail}>`,
        to: email.trim(),
        subject: 'Reset Your Password',
        html: `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
              <h2 style="color: #2563eb;">Reset Your Password</h2>
              <p>Hello,</p>
              <p>We received a request to reset your password for your NMYSG account.</p>
              <p>Click the button below to reset your password:</p>
              <p style="text-align: center; margin: 30px 0;">
                <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 6px; font-weight: bold;">Reset Password</a>
              </p>
              <p>Or copy and paste this link into your browser:</p>
              <p style="word-break: break-all; color: #2563eb;">${resetUrl}</p>
              <p style="color: #666; font-size: 14px; margin-top: 30px;">
                This link will expire in 1 hour. If you didn't request a password reset, please ignore this email.
              </p>
              <p style="color: #666; font-size: 14px; margin-top: 20px;">
                Best regards,<br>The NMYSG Team
              </p>
            </body>
          </html>
        `,
        text: `
          Reset Your Password

          We received a request to reset your password for your NMYSG account.

          Click the link below to reset your password:
          ${resetUrl}

          This link will expire in 1 hour. If you didn't request a password reset, please ignore this email.

          Best regards,
          The NMYSG Team
        `,
      })

      console.log('Resend API response:', JSON.stringify(emailResponse, null, 2))

      // Check for Resend API errors (Resend returns { data, error } format)
      if (emailResponse.error) {
        console.error('Resend API returned an error:', emailResponse.error)
        // Clean up the token if email failed
        await supabaseAdmin
          .from('password_reset_tokens')
          .delete()
          .eq('token', resetToken)

        return res.status(500).json({
          error: `Error sending email: ${emailResponse.error.message || emailResponse.error}`
        })
      }

      if (!emailResponse.data || !emailResponse.data.id) {
        console.error('Resend API response missing email ID:', emailResponse)
        // Clean up the token if email failed
        await supabaseAdmin
          .from('password_reset_tokens')
          .delete()
          .eq('token', resetToken)

        return res.status(500).json({ error: 'Error sending email: Invalid response from email service' })
      }

      console.log('Password reset email sent successfully. Email ID:', emailResponse.data.id)

      return res.status(200).json({
        message: 'If an account with that phone number exists, a password reset link has been sent.',
        email: email,
        debug: {
          userFound: true,
          hasEmail: true,
          emailSent: true,
          searchedPhone: phone
        }
      })
    } catch (emailError) {
      console.error('Exception while sending email:', emailError)
      console.error('Error details:', JSON.stringify(emailError, Object.getOwnPropertyNames(emailError), 2))
      // Clean up the token if email failed
      await supabaseAdmin
        .from('password_reset_tokens')
        .delete()
        .eq('token', resetToken)

      return res.status(500).json({
        error: `Error sending email: ${emailError.message || 'Please try again later.'}`
      })
    }
  } catch (error) {
    console.error('Unexpected error:', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
}
