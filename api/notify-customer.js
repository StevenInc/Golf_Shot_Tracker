import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'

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
        const { registrationId } = req.body

        if (!registrationId) {
            return res.status(400).json({ error: 'Registration ID is required' })
        }

        // Get environment variables
        const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
        const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
        const resendApiKey = process.env.RESEND_API_KEY
        const senderEmail = process.env.SENDER_EMAIL || 'support@nevermissyurshotgolf.com'

        if (!supabaseUrl || !supabaseServiceKey || !resendApiKey) {
            console.error('Missing environment variables')
            return res.status(500).json({ error: 'Server configuration error' })
        }

        // Create admin client
        const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

        // 1. Fetch registration details
        // Note: We fetch user_profile separately to avoid potential foreign key join issues
        // if the relationship is not explicitly defined for automatic joining.
        const { data: registration, error: regError } = await supabaseAdmin
            .from('event_registrations')
            .select(`
        *,
        events (name)
      `)
            .eq('id', registrationId)
            .single()

        if (regError) {
            console.error('Error fetching registration:', regError)
            return res.status(404).json({ error: 'Registration not found', details: regError })
        }

        if (!registration) {
            console.error('Registration not found (no data returned)')
            return res.status(404).json({ error: 'Registration not found' })
        }

        // 2. Fetch user profile
        const { data: userProfile, error: profileError } = await supabaseAdmin
            .from('user_profile')
            .select('email, first_name')
            .eq('id', registration.user_id)
            .single()

        if (profileError || !userProfile) {
            console.error('Error fetching user profile:', profileError)
            return res.status(404).json({ error: 'User profile not found', details: profileError })
        }

        const userEmail = userProfile.email
        const userName = userProfile.first_name || 'Golfer'
        const eventName = registration.events?.name || 'the event'
        const videoUrl = registration.video_url

        if (!userEmail) {
            return res.status(400).json({ error: 'User email not found' })
        }

        if (!videoUrl) {
            return res.status(400).json({ error: 'Video URL is missing' })
        }

        // 3. Send Email
        const resend = new Resend(resendApiKey)
        const { data: emailData, error: emailError } = await resend.emails.send({
            from: `NMYSG <${senderEmail}>`,
            to: userEmail,
            subject: 'Your Golf Video is Ready!',
            html: `
        <!DOCTYPE html>
        <html>
          <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #2563eb;">Your Video is Ready!</h2>
            <p>Hi ${userName},</p>
            <p>Great news! Your video from <strong>${eventName}</strong> has been processed and is ready for viewing.</p>
            <p>Click the button below to watch your swing:</p>
            <p style="text-align: center; margin: 30px 0;">
              <a href="${videoUrl}" style="display: inline-block; padding: 12px 24px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 6px; font-weight: bold;">Watch Video</a>
            </p>
            <p>Or copy this link: <br><a href="${videoUrl}">${videoUrl}</a></p>
            <p>Thanks for using Never Miss Your Shot Golf!</p>
          </body>
        </html>
      `
        })

        if (emailError) {
            console.error('Error sending email:', emailError)
            return res.status(500).json({ error: 'Failed to send email' })
        }

        // 3. Update registration status
        const { error: updateError } = await supabaseAdmin
            .from('event_registrations')
            .update({ is_completed: true })
            .eq('id', registrationId)

        if (updateError) {
            console.error('Error updating registration status:', updateError)
            // Note: Email was sent but DB update failed. This is a partial failure state.
            return res.status(500).json({ error: 'Email sent but failed to update status' })
        }

        return res.status(200).json({ success: true, message: 'Notification sent and status updated' })

    } catch (error) {
        console.error('Unexpected error:', error)
        return res.status(500).json({ error: 'Internal server error' })
    }
}
