import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'

export const Register = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Get registration data from location state
  const registrationData = location.state

  useEffect(() => {
    // If no registration data, redirect back to event signup
    if (!registrationData) {
      navigate('/eventSignup')
      return
    }
  }, [registrationData, navigate])

  const handlePayment = async () => {
    setLoading(true)
    setError(null)

    try {
      // TODO: Integrate with Google/Apple Pay API
      // For now, we'll simulate payment processing

      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 2000))

      // Simulate payment success/failure (90% success rate for demo)
      const paymentSuccess = Math.random() > 0.1

      if (paymentSuccess) {
        const paymentIntentId = `pi_${Date.now()}`

        // Payment successful - update registration status in database
        if (registrationData.registrationId) {
          const { error: updateError } = await supabase
            .from('event_registrations')
            .update({
              payment_status: 'paid',
              payment_intent_id: paymentIntentId,
              updated_at: new Date().toISOString()
            })
            .eq('id', registrationData.registrationId)

          if (updateError) {
            console.error('Error updating registration:', updateError)
            // Still navigate to confirmation, but log the error
          } else {
            // Fetch the registration to get course_id and event_id
            const { data: registration, error: fetchError } = await supabase
              .from('event_registrations')
              .select('course_id, event_id')
              .eq('id', registrationData.registrationId)
              .single()

            if (!fetchError && registration) {
              // Insert payment history record
              const { error: historyError } = await supabase
                .from('payment_history')
                .insert({
                  user_id: user.id,
                  course_id: registration.course_id,
                  event_id: registration.event_id,
                  payment_intent_id: paymentIntentId,
                  amount_paid: registrationData.eventPrice || 0,
                  payment_date: new Date().toISOString()
                })

              if (historyError) {
                console.error('Error creating payment history:', historyError)
                // Non-critical error - payment was successful, just log it
              }
            }
          }
        }

        // Navigate to payment confirmation page
        navigate('/payment-confirmation', {
          state: { registrationData }
        })
      } else {
        // Payment failed - update registration status if it exists
        if (registrationData.registrationId) {
          await supabase
            .from('event_registrations')
            .update({
              payment_status: 'failed',
              updated_at: new Date().toISOString()
            })
            .eq('id', registrationData.registrationId)
        }

        // Payment failed - show error and redirect back
        setError('Error: your payment didn\'t make it - try another card?')
        setLoading(false)
        // Don't auto-redirect, let user try again or cancel
      }
    } catch (err) {
      setError('Payment processing error. Please try again.')
      setLoading(false)
    }
  }

  if (!registrationData) {
    return null // Will redirect in useEffect
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 max-w-md w-full">
        <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100">
          Complete Registration
        </h2>

        {error && (
          <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 rounded">
            {error}
          </div>
        )}

        <div className="mb-6 space-y-2">
          <p className="text-gray-700 dark:text-gray-300">
            <span className="font-semibold">Event:</span> {registrationData.eventName}
          </p>
          <p className="text-gray-700 dark:text-gray-300">
            <span className="font-semibold">Course:</span> {registrationData.courseName}
          </p>
          <p className="text-gray-700 dark:text-gray-300">
            <span className="font-semibold">Nickname:</span> {registrationData.nickname}
          </p>
          <p className="text-gray-700 dark:text-gray-300">
            <span className="font-semibold">Amount:</span> ${registrationData.eventPrice}
          </p>
        </div>

        <button
          onClick={handlePayment}
          disabled={loading}
          className="w-full px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Processing Payment...' : 'Pay Now'}
        </button>

        <button
          onClick={() => navigate('/eventSignup')}
          disabled={loading}
          className="w-full mt-3 px-6 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}
