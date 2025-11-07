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

// Initialize Stripe (using publishable key from environment)
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '')

// Payment form component that uses Stripe Elements
const PaymentForm = ({
  amount,
  isEventPayment,
  eventData,
  selectedPlan,
  plans,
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
            paymentType: isEventPayment ? 'event' : 'membership',
            ...(isEventPayment && eventData ? {
              eventId: eventData.eventId,
              courseId: eventData.courseId,
              registrationId: eventData.registrationId,
            } : {
              planId: selectedPlan,
            }),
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

  const handlePaymentSuccess = async (paymentIntentId) => {
    setLoading(true)
    setError(null)

    try {
      const plan = plans.find(p => p.id === selectedPlan)
      const amount = isEventPayment ? eventData?.eventPrice : plan?.price

      // Confirm payment with backend
      const response = await fetch('/api/confirm-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          paymentIntentId,
          userId: user.id,
          paymentType: isEventPayment ? 'event' : 'membership',
          ...(isEventPayment ? {
            courseId: eventData?.courseId,
            eventId: eventData?.eventId,
            registrationId: eventData?.registrationId,
            eventName: eventData?.eventName,
            courseName: eventData?.courseName,
            eventPrice: eventData?.eventPrice,
            amount: amount,
          } : {
            planId: selectedPlan,
            planName: plan?.name,
            amount: amount,
          }),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to confirm payment')
      }

      // Navigate based on payment type
      if (isEventPayment) {
        navigate('/payment-confirmation', {
          state: eventData
        })
      } else {
        navigate('/dashboard', {
          state: {
            paymentSuccess: true,
            plan: plan?.name,
            amount: amount
          }
        })
      }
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

  const selectedPlanData = plans.find(p => p.id === selectedPlan)
  const amount = isEventPayment ? eventData?.eventPrice : selectedPlanData?.price

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-3 md:p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 md:p-6 max-w-2xl w-full">
        <div className="mb-4 md:mb-6">
          <h2 className="text-2xl md:text-3xl font-bold mb-2 text-gray-900 dark:text-gray-100">
            {isEventPayment ? 'Complete Registration' : 'Complete Your Membership'}
          </h2>
          <p className="text-sm md:text-base text-gray-600 dark:text-gray-400">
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
                  selectedPlan={selectedPlan}
                  plans={plans}
                  onSuccess={handlePaymentSuccess}
                  onError={handlePaymentError}
                />
              </Elements>
            ) : (
              <p className="text-gray-600 dark:text-gray-400">
                Please {!isEventPayment && 'select a plan and'} review your order to proceed with payment.
              </p>
            )}
          </div>
        )}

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

        {!isEventPayment && (
          <button
            onClick={() => navigate('/dashboard')}
            disabled={loading}
            className="w-full px-6 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors mt-3"
          >
            Skip for Now
          </button>
        )}
        {isEventPayment && paymentMethod !== 'card' && (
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
  )
}
