import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { supabase } from '../lib/supabase'
import { loadStripe } from '@stripe/stripe-js'
import {
  Elements,
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
  useStripe,
  useElements
} from '@stripe/react-stripe-js'
import { Header } from './Header'

// Initialize Stripe (using publishable key from environment)
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '')

// Payment form component that uses Stripe Elements
const PaymentForm = ({
  amount,
  isEventPayment,
  eventData,
  onSuccess,
  onError
}) => {
  const stripe = useStripe()
  const elements = useElements()
  const { theme } = useTheme()
  const [processing, setProcessing] = useState(false)
  const [clientSecret, setClientSecret] = useState(null)
  const [paymentIntentId, setPaymentIntentId] = useState(null)

  useEffect(() => {
    // Create payment intent when amount is available
    if (amount && amount > 0) {
      createPaymentIntent()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amount])

  const createPaymentIntent = async () => {
    try {
      const response = await fetch('/api/create-payment-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amount,
          currency: 'usd',
          metadata: {
            paymentType: 'event',
            eventId: eventData?.eventId,
            courseId: eventData?.courseId,
            registrationId: eventData?.registrationId,
          },
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create payment intent')
      }

      setClientSecret(data.clientSecret)
      setPaymentIntentId(data.paymentIntentId)
    } catch (err) {
      console.error('Error creating payment intent:', err)
      onError(err.message || 'Failed to initialize payment')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!stripe || !elements || !clientSecret) {
      onError('Stripe not loaded. Please refresh the page.')
      return
    }

    setProcessing(true)

    try {
      const cardNumberElement = elements.getElement(CardNumberElement)

      if (!cardNumberElement) {
        throw new Error('Card number element not found')
      }

      const { error: stripeError, paymentIntent } = await stripe.confirmCardPayment(
        clientSecret,
        {
          payment_method: {
            card: cardNumberElement,
          },
        }
      )

      if (stripeError) {
        onError(stripeError.message || 'Payment failed')
        setProcessing(false)
        return
      }

      if (paymentIntent.status === 'succeeded') {
        onSuccess(paymentIntent.id)
      } else {
        onError(`Payment status: ${paymentIntent.status}`)
        setProcessing(false)
      }
    } catch (err) {
      console.error('Payment error:', err)
      onError(err.message || 'Payment processing error')
      setProcessing(false)
    }
  }

  const cardElementOptions = {
    style: {
      base: {
        fontSize: '16px',
        color: theme === 'dark' ? '#1F2937' : '#374151',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        '::placeholder': {
          color: '#9CA3AF',
        },
      },
      invalid: {
        color: '#EF4444',
        iconColor: '#EF4444',
      },
    },
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="card-information">
        <h3 className="text-lg md:text-xl font-medium text-gray-900 dark:text-gray-100 mb-2">
          Card information
        </h3>
        <div className="credit-card-date-cvc bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg">
          {/* Card Number Field */}
          <div className="credit-card-number mb-2 border-b border-gray-200 dark:border-gray-700">
            <div className="stripe-card-number-container">
              <CardNumberElement
                options={cardElementOptions}
                className="stripe-card-number"
              />
            </div>
          </div>

          {/* Expiry and CVC Fields - Side by Side */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="stripe-card-expiry-container">
                <CardExpiryElement
                  options={cardElementOptions}
                  className="stripe-card-expiry"
                />
              </div>
            </div>
            <div>
              <div className="stripe-card-cvc-container">
                <CardCvcElement
                  options={cardElementOptions}
                  className="stripe-card-cvc"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      <button
        type="submit"
        disabled={!stripe || processing || !clientSecret}
        className="w-full px-6 py-4 md:py-3 bg-green-600 hover:bg-green-700 text-white font-semibold text-lg md:text-base rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md"
      >
        {processing ? 'Processing...' : `Pay $${amount?.toFixed(2) || '0.00'}`}
      </button>
    </form>
  )
}

export const Payments = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, profile } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [paymentMethod, setPaymentMethod] = useState('card') // 'card', 'google', 'apple'

  // Determine if user has profile data for Header
  const hasProfileData = profile?.first_name &&
    profile?.last_name &&
    profile?.nick_name &&
    profile?.email

  // Check if this is an event registration payment
  const isEventPayment = location.state?.type === 'event'
  const eventData = isEventPayment ? location.state : null

  // Redirect to dashboard if this is not an event payment (membership plans removed)
  useEffect(() => {
    if (!isEventPayment) {
      navigate('/dashboard', { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEventPayment])

  const handlePaymentSuccess = async (paymentIntentId) => {
    setLoading(true)
    setError(null)

    try {
      const amount = eventData?.eventPrice

      // Confirm payment with backend
      const response = await fetch('/api/confirm-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          paymentIntentId,
          userId: user.id,
          paymentType: 'event',
          courseId: eventData?.courseId,
          eventId: eventData?.eventId,
          registrationId: eventData?.registrationId,
          eventName: eventData?.eventName,
          courseName: eventData?.courseName,
          eventPrice: eventData?.eventPrice,
          amount: amount,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to confirm payment')
      }

      // Send notification email to info@
      try {
        await fetch('/api/notify-signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventName: eventData?.eventName,
            courseName: eventData?.courseName,
            userName: `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() || eventData?.nickname,
            userEmail: user.email,
            userPhone: profile?.phone || '',
            amount: amount,
            registrationId: eventData?.registrationId,
            paymentStatus: 'Paid'
          })
        })
      } catch (notifyError) {
        console.error('Failed to send signup notification:', notifyError)
        // Continue flow even if notification fails
      }

      // Navigate to payment confirmation
      navigate('/payment-confirmation', {
        state: eventData
      })
    } catch (err) {
      console.error('Error confirming payment:', err)
      setError(err.message || 'Failed to confirm payment. Please contact support.')
      setLoading(false)
    }
  }

  const handlePaymentError = (errorMessage) => {
    setError(errorMessage)
    setLoading(false)
  }

  const amount = eventData?.eventPrice

  // Don't render if not an event payment (will redirect)
  if (!isEventPayment) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Header hasProfile={hasProfileData} />
      <div className="flex items-center justify-center p-3 md:p-4 min-h-[calc(100vh-4rem)]">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 md:p-6 max-w-2xl w-full">
          <div className="mb-4 md:mb-6">
            <h2 className="text-2xl md:text-3xl font-bold mb-2 text-gray-900 dark:text-gray-100">
              Complete Registration
            </h2>
            <p className="text-sm md:text-base text-gray-600 dark:text-gray-400">
              Complete your event registration by processing payment.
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


          {/* Payment Method Selection - Currently only Card is supported */}
          {paymentMethod === 'card' && (
            <div className="mb-4 md:mb-6">
              <h3 className="text-base md:text-lg font-semibold mb-3 md:mb-4 text-gray-900 dark:text-gray-100">
                Payment Details
              </h3>
              {amount && amount > 0 ? (
                <Elements stripe={stripePromise}>
                  <PaymentForm
                    amount={amount}
                    isEventPayment={isEventPayment}
                    eventData={eventData}
                    onSuccess={handlePaymentSuccess}
                    onError={handlePaymentError}
                  />
                </Elements>
              ) : (
                <p className="text-gray-600 dark:text-gray-400">
                  Please review your order to proceed with payment.
                </p>
              )}
            </div>
          )}

          {/* Order Summary */}
          {eventData && (
            <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <h3 className="text-lg font-semibold mb-3 text-gray-900 dark:text-gray-100">
                Order Summary
              </h3>
              <div className="space-y-2">
                <div className="flex justify-between text-gray-700 dark:text-gray-300">
                  <span>{eventData.eventName}</span>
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
          )}

          {/* Action Buttons */}
          {paymentMethod !== 'card' && (
            <div className="space-y-3">
              <button
                disabled={true}
                className="w-full px-6 py-3 bg-gray-400 text-white font-medium rounded-lg cursor-not-allowed opacity-50"
              >
                {paymentMethod === 'google' ? 'Google Pay' : 'Apple Pay'} - Coming Soon
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('card')}
                className="w-full px-6 py-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
              >
                Use Credit/Debit Card Instead
              </button>
            </div>
          )}

          {paymentMethod !== 'card' && (
            <button
              onClick={() => navigate('/eventSignup')}
              disabled={loading}
              className="w-full px-6 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors mt-3"
            >
              Cancel
            </button>
          )}

          <p className="mt-4 text-xs text-center text-gray-500 dark:text-gray-400">
            By continuing, you agree to our Terms of Service and Privacy Policy.
            Your payment information is secure and encrypted.
          </p>
        </div>
      </div>
    </div>
  )
}
