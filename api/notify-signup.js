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
        const {
            eventName,
            courseName,
            userName,
            userEmail,
            userPhone,
            amount,
            registrationId,
            paymentStatus
        } = req.body

        // Validate required fields
        if (!eventName || !courseName || !userEmail) {
            return res.status(400).json({ error: 'Missing required signup details' })
        }

        // Get environment variables
        const resendApiKey = process.env.RESEND_API_KEY
        const senderEmail = process.env.SENDER_EMAIL || 'support@nevermissyourshotgolf.com'
        const targetEmail = 'info@nevermissyourshotgolf.com'

        if (!resendApiKey) {
            console.error('Missing RESEND_API_KEY')
            return res.status(500).json({ error: 'Server configuration error' })
        }

        const resend = new Resend(resendApiKey)

        // Send email to info@nevermissyourshotgolf.com
        const { data, error } = await resend.emails.send({
            from: `NMYSG System <${senderEmail}>`,
            to: targetEmail,
            subject: `New Event Signup: ${eventName}`,
            html: `
        <!DOCTYPE html>
        <html>
          <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #2563eb;">New Event Signup</h2>
            <div style="background-color: #f3f4f6; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <h3 style="margin-top: 0;">Event Details</h3>
              <p><strong>Event:</strong> ${eventName}</p>
              <p><strong>Course:</strong> ${courseName}</p>
              <p><strong>Amount:</strong> $${amount || '0.00'}</p>
              <p><strong>Status:</strong> ${paymentStatus || 'Pending'}</p>
              
              <h3 style="margin-top: 15px;">Client Details</h3>
              <p><strong>Name:</strong> ${userName || 'N/A'}</p>
              <p><strong>Email:</strong> ${userEmail}</p>
              <p><strong>Phone:</strong> ${userPhone || 'N/A'}</p>
              <p><strong>Registration ID:</strong> ${registrationId || 'N/A'}</p>
            </div>
            <p style="font-size: 12px; color: #666;">
              This is an automated notification from the NMYSG system.
            </p>
          </body>
        </html>
      `
        })

        if (error) {
            console.error('Error sending signup notification:', error)
            return res.status(500).json({ error: 'Failed to send notification email' })
        }

        return res.status(200).json({
            success: true,
            message: 'Signup notification sent successfully'
        })

    } catch (error) {
        console.error('Unexpected error in notify-signup:', error)
        return res.status(500).json({ error: 'Internal server error' })
    }
}
