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
        const { id, name, phone, problem } = req.body

        if (!id || !name || !phone || !problem) {
            return res.status(400).json({ error: 'Missing required ticket details' })
        }

        // Get environment variables
        const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
        const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
        const resendApiKey = process.env.RESEND_API_KEY
        const senderEmail = process.env.SENDER_EMAIL || 'support@nevermissyurshotgolf.com'
        const siteUrl = process.env.VITE_SITE_URL || process.env.SITE_URL || 'http://localhost:5173'

        if (!supabaseUrl || !supabaseServiceKey || !resendApiKey) {
            console.error('Missing environment variables')
            return res.status(500).json({ error: 'Server configuration error' })
        }

        // Create admin client
        const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

        // 1. Fetch all admins
        const { data: admins, error: adminsError } = await supabaseAdmin
            .from('user_profile')
            .select('id, email, first_name, last_name')
            .eq('isadmin', true)

        if (adminsError) {
            console.error('Error fetching admins:', adminsError)
            return res.status(500).json({ error: 'Failed to fetch admins' })
        }

        if (!admins || admins.length === 0) {
            console.warn('No admins found to notify')
            return res.status(200).json({ message: 'No admins found to notify' })
        }

        const adminEmails = admins.map(admin => admin.email).filter(email => email)

        if (adminEmails.length === 0) {
            console.warn('No valid admin emails found')
            return res.status(200).json({ message: 'No valid admin emails found' })
        }

        // 2. Send Email to all admins
        const resend = new Resend(resendApiKey)

        // Helper function to delay between emails
        const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms))

        // Send emails sequentially with delay to avoid rate limiting
        const results = []
        for (let i = 0; i < adminEmails.length; i++) {
            const email = adminEmails[i]
            try {
                const result = await resend.emails.send({
                    from: `NMYSG Support <${senderEmail}>`,
                    to: email,
                    subject: `New Help Ticket from ${name}`,
                    html: `
          <!DOCTYPE html>
          <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
              <h2 style="color: #2563eb;">New Help Ticket Submitted</h2>
              <p><strong>Name:</strong> ${name}</p>
              <p><strong>Phone:</strong> ${phone}</p>
              <div style="background-color: #f3f4f6; padding: 15px; border-radius: 6px; margin: 20px 0;">
                <p style="margin: 0; font-weight: bold;">Problem Description:</p>
                <p style="margin-top: 5px;">${problem.replace(/\n/g, '<br>')}</p>
              </div>
              <p>
                <a href="${siteUrl}/admin" style="display: inline-block; padding: 10px 20px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 6px; font-weight: bold;">View in Admin Dashboard</a>
              </p>
            </body>
          </html>
        `
                })
                results.push({ email, success: true, result })

                // Wait 1 second before sending next email (except for the last one)
                if (i < adminEmails.length - 1) {
                    await delay(1000)
                }
            } catch (error) {
                console.error(`Failed to send email to: ${email}`, error)
                results.push({ email, success: false, error: error.message })
            }
        }

        const successCount = results.filter(r => r.success).length
        const failureCount = results.filter(r => !r.success).length

        if (failureCount > 0) {
            console.error(`Failed to send ${failureCount} email(s)`)
        }

        return res.status(200).json({
            success: true,
            message: `Sent notifications to ${successCount} of ${adminEmails.length} admins`,
            details: {
                successful: successCount,
                failed: failureCount
            }
        })

    } catch (error) {
        console.error('Unexpected error:', error)
        return res.status(500).json({ error: 'Internal server error' })
    }
}
