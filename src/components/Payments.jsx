import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'

export const Payments = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, profile } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [selectedPlan, setSelectedPlan] = useState(null)
  const [paymentMethod, setPaymentMethod] = useState('card') // 'card', 'google', 'apple'

  // Check if this is an event registration payment
  const isEventPayment = location.state?.type === 'event'
  const eventData = isEventPayment ? location.state : null

  // Payment plans - you can customize these
  const plans = [
    {
      id: 'annual',
      name: 'Annual Membership',
      price: 99.99,
      period: 'year',
      description: 'Best value - Save 20% with annual membership',
      popular: true
    },
    {
      id: 'monthly',
      name: 'Monthly Membership',
      price: 9.99,
      period: 'month',
      description: 'Flexible monthly billing'
    }
  ]

  useEffect(() => {
    // Set default plan to annual if available (only for membership payments)
    if (!isEventPayment && plans.length > 0 && !selectedPlan) {
      const popularPlan = plans.find(p => p.popular) || plans[0]
      setSelectedPlan(popularPlan.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEventPayment])

  const handlePayment = async () => {
    if (isEventPayment) {
      // Handle event registration payment
      await handleEventPayment()
    } else {
      // Handle membership payment
      if (!selectedPlan) {
        setError('Please select a payment plan')
        return
      }

      setLoading(true)
      setError(null)

      try {
        // TODO: Integrate with actual payment processor (Stripe, etc.)
        // For now, we'll simulate payment processing

        const plan = plans.find(p => p.id === selectedPlan)
        if (!plan) {
          throw new Error('Selected plan not found')
        }

        // Simulate payment processing
        await new Promise(resolve => setTimeout(resolve, 2000))

        // Simulate payment success/failure (90% success rate for demo)
        const paymentSuccess = Math.random() > 0.1

        if (paymentSuccess) {
          // Payment successful - record payment in database
          const paymentData = {
            user_id: user.id,
            plan_id: selectedPlan,
            plan_name: plan.name,
            amount: plan.price,
            payment_method: paymentMethod,
            payment_intent_id: `pi_${Date.now()}`,
            status: 'paid',
            created_at: new Date().toISOString()
          }

          // Try to insert payment record (if table exists)
          try {
            const { error: paymentError } = await supabase
              .from('payments')
              .insert(paymentData)

            if (paymentError && paymentError.code !== '42P01') {
              console.error('Error recording payment:', paymentError)
            }
          } catch (err) {
            console.log('Payments table not found - skipping payment record')
          }

          // Update user profile to indicate they've paid
          try {
            await supabase
              .from('user_profile')
              .update({
                membership_status: 'active',
                membership_plan: selectedPlan,
                membership_start_date: new Date().toISOString()
              })
              .eq('id', user.id)
          } catch (err) {
            console.log('Could not update membership status - column may not exist')
          }

          // Navigate to dashboard with success message
          navigate('/dashboard', {
            state: {
              paymentSuccess: true,
              plan: plan.name,
              amount: plan.price
            }
          })
        } else {
          // Payment failed
          setError('Payment processing failed. Please try again or use a different payment method.')
          setLoading(false)
        }
      } catch (err) {
        setError(err.message || 'Payment processing error. Please try again.')
        setLoading(false)
      }
    }
  }

  const handleEventPayment = async () => {
    if (!eventData) {
      setError('Event registration data not found')
      return
    }

    setLoading(true)
    setError(null)

    try {
      // TODO: Integrate with actual payment processor (Stripe, etc.)
      // For now, we'll simulate payment processing

      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 2000))

      // Simulate payment success/failure (90% success rate for demo)
      const paymentSuccess = Math.random() > 0.1

      if (paymentSuccess) {
        const paymentIntentId = `pi_${Date.now()}`

        // Payment successful - update registration status in database
        if (eventData.registrationId) {
          const { error: updateError } = await supabase
            .from('event_registrations')
            .update({
              payment_status: 'paid',
              payment_intent_id: paymentIntentId,
              updated_at: new Date().toISOString()
            })
            .eq('id', eventData.registrationId)

          if (updateError) {
            console.error('Error updating registration:', updateError)
            // Still navigate to confirmation, but log the error
          } else {
            // Insert payment history record
            if (eventData.courseId && eventData.eventId) {
              const { error: historyError } = await supabase
                .from('payment_history')
                .insert({
                  user_id: user.id,
                  course_id: eventData.courseId,
                  event_id: eventData.eventId,
                  payment_intent_id: paymentIntentId,
                  amount_paid: eventData.eventPrice || 0,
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
          state: eventData
        })
      } else {
        // Payment failed - update registration status if it exists
        if (eventData.registrationId) {
          await supabase
            .from('event_registrations')
            .update({
              payment_status: 'failed',
              updated_at: new Date().toISOString()
            })
            .eq('id', eventData.registrationId)
        }

        // Payment failed - show error
        setError('Payment processing failed. Please try again or use a different payment method.')
        setLoading(false)
      }
    } catch (err) {
      setError(err.message || 'Payment processing error. Please try again.')
      setLoading(false)
    }
  }

  const selectedPlanData = plans.find(p => p.id === selectedPlan)
  const amount = isEventPayment ? eventData?.eventPrice : selectedPlanData?.price

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 max-w-2xl w-full">
        <div className="mb-6">
          <h2 className="text-3xl font-bold mb-2 text-gray-900 dark:text-gray-100">
            {isEventPayment ? 'Complete Registration' : 'Complete Your Membership'}
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            {isEventPayment
              ? 'Complete your event registration by processing payment.'
              : `Welcome, ${profile?.first_name || 'there'}! Choose a membership plan to get started.`
            }
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 rounded">
            {error}
          </div>
        )}

        {/* Event Registration Details */}
        {isEventPayment && eventData && (
          <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <h3 className="text-lg font-semibold mb-3 text-gray-900 dark:text-gray-100">
              Registration Details
            </h3>
            <div className="space-y-2">
              <p className="text-gray-700 dark:text-gray-300">
                <span className="font-semibold">Event:</span> {eventData.eventName}
              </p>
              <p className="text-gray-700 dark:text-gray-300">
                <span className="font-semibold">Course:</span> {eventData.courseName}
              </p>
              <p className="text-gray-700 dark:text-gray-300">
                <span className="font-semibold">Nickname:</span> {eventData.nickname}
              </p>
            </div>
          </div>
        )}

        {/* Payment Plans - Only show for membership payments */}
        {!isEventPayment && (
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">
              Select a Plan
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {plans.map((plan) => (
                <div
                  key={plan.id}
                  onClick={() => setSelectedPlan(plan.id)}
                  className={`relative p-4 border-2 rounded-lg cursor-pointer transition-all ${
                    selectedPlan === plan.id
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
                  }`}
                >
                  {plan.popular && (
                    <span className="absolute top-2 right-2 bg-blue-600 text-white text-xs px-2 py-1 rounded">
                      Popular
                    </span>
                  )}
                  <div className="mb-2">
                    <h4 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                      {plan.name}
                    </h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      {plan.description}
                    </p>
                  </div>
                  <div className="mt-4">
                    <span className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                      ${plan.price}
                    </span>
                    <span className="text-gray-600 dark:text-gray-400">
                      /{plan.period}
                    </span>
                  </div>
                  {selectedPlan === plan.id && (
                    <div className="mt-3 flex items-center text-blue-600 dark:text-blue-400">
                      <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      <span className="text-sm font-medium">Selected</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Payment Method Selection */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">
            Payment Method
          </h3>
          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setPaymentMethod('card')}
              className={`p-3 border-2 rounded-lg transition-all ${
                paymentMethod === 'card'
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'border-gray-300 dark:border-gray-600 hover:border-gray-400'
              }`}
            >
              <svg className="w-8 h-8 mx-auto mb-2 text-gray-600 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
              <span className="text-sm text-gray-700 dark:text-gray-300">Card</span>
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod('google')}
              className={`p-3 border-2 rounded-lg transition-all ${
                paymentMethod === 'google'
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'border-gray-300 dark:border-gray-600 hover:border-gray-400'
              }`}
            >
              <svg className="w-8 h-8 mx-auto mb-2 text-gray-600 dark:text-gray-400" fill="currentColor" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              <span className="text-sm text-gray-700 dark:text-gray-300">Google Pay</span>
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod('apple')}
              className={`p-3 border-2 rounded-lg transition-all ${
                paymentMethod === 'apple'
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'border-gray-300 dark:border-gray-600 hover:border-gray-400'
              }`}
            >
              <svg className="w-8 h-8 mx-auto mb-2 text-gray-600 dark:text-gray-400" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
              </svg>
              <span className="text-sm text-gray-700 dark:text-gray-300">Apple Pay</span>
            </button>
          </div>
        </div>

        {/* Order Summary */}
        {(!isEventPayment && selectedPlanData) || (isEventPayment && eventData) ? (
          <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <h3 className="text-lg font-semibold mb-3 text-gray-900 dark:text-gray-100">
              Order Summary
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between text-gray-700 dark:text-gray-300">
                <span>{isEventPayment ? eventData.eventName : selectedPlanData.name}</span>
                <span>${amount}</span>
              </div>
              <div className="border-t border-gray-300 dark:border-gray-600 pt-2 mt-2">
                <div className="flex justify-between text-lg font-bold text-gray-900 dark:text-gray-100">
                  <span>Total</span>
                  <span>${amount}</span>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* Action Buttons */}
        <div className="space-y-3">
          <button
            onClick={handlePayment}
            disabled={loading || (!isEventPayment && !selectedPlan)}
            className="w-full px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Processing Payment...' : `Pay $${amount || '0.00'}`}
          </button>
          {!isEventPayment && (
            <button
              onClick={() => navigate('/dashboard')}
              disabled={loading}
              className="w-full px-6 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              Skip for Now
            </button>
          )}
          {isEventPayment && (
            <button
              onClick={() => navigate('/eventSignup')}
              disabled={loading}
              className="w-full px-6 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              Cancel
            </button>
          )}
        </div>

        <p className="mt-4 text-xs text-center text-gray-500 dark:text-gray-400">
          By continuing, you agree to our Terms of Service and Privacy Policy.
          Your payment information is secure and encrypted.
        </p>
      </div>
    </div>
  )
}
