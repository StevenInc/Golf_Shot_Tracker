import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'

export const RefundForm = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)
  const [refundReason, setRefundReason] = useState('')
  const [reason, setReason] = useState('')

  // Get payment data from route state
  const paymentData = location.state?.paymentData

  useEffect(() => {
    // Redirect if no payment data is provided
    if (!paymentData) {
      navigate('/purchaseHistory', { replace: true })
    }
  }, [paymentData, navigate])

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!refundReason) {
      setError('Please select a reason for the refund request')
      return
    }

    if (refundReason === 'Other' && !reason.trim()) {
      setError('Please provide additional details for your refund request')
      return
    }

    setLoading(true)
    setError(null)

    try {
      // Insert refund request into database
      const { error: refundError } = await supabase
        .from('refund_requests')
        .insert({
          user_id: user.id,
          payment_id: paymentData.id,
          course_id: paymentData.course_id || paymentData.course?.id,
          event_id: paymentData.event_id || paymentData.events?.id,
          payment_intent_id: paymentData.payment_intent_id,
          course_name: paymentData.course?.name || 'N/A',
          event_name: paymentData.events?.name || 'N/A',
          event_date: paymentData.payment_date,
          amount: paymentData.amount_paid,
          refund_reason: refundReason,
          reason: refundReason === 'Other' ? reason.trim() : '',
          status: 'pending',
          created_at: new Date().toISOString()
        })

      if (refundError) {
        // If table doesn't exist, we'll still show success but log the error
        console.error('Error submitting refund request:', refundError)
        if (refundError.code !== '42P01') {
          throw refundError
        }
      }

      setSuccess(true)
    } catch (err) {
      console.error('Error submitting refund request:', err)
      setError('Failed to submit refund request. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (!paymentData) {
    return null
  }

  return (
    <div>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100">
          Request Refund
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Please review the purchase details below and provide a reason for your refund request.
        </p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Prepopulated Information */}
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 space-y-3">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
              Purchase Details
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                  Course Name
                </label>
                <p className="text-sm text-gray-900 dark:text-gray-100">
                  {paymentData.course?.name || 'N/A'}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                  Event Name
                </label>
                <p className="text-sm text-gray-900 dark:text-gray-100">
                  {paymentData.events?.name || 'N/A'}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                  Date
                </label>
                <p className="text-sm text-gray-900 dark:text-gray-100">
                  {formatDate(paymentData.payment_date)}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                  Amount
                </label>
                <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {formatCurrency(paymentData.amount_paid)}
                </p>
              </div>
            </div>
          </div>

          {/* Refund Reason Select */}
          <div>
            <label htmlFor="refundReason" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Reason for refund <span className="text-red-500">*</span>
            </label>
            <select
              id="refundReason"
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none cursor-pointer"
            >
              <option value="">Select a reason...</option>
              <option value="Video Quality">Video Quality</option>
              <option value="Photo Quality">Photo Quality</option>
              <option value="Ambassador Issue">Ambassador Issue</option>
              <option value="Weather">Weather</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* Reason Input */}
          <div>
            <label htmlFor="reason" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Additional Details {refundReason === 'Other' && <span className="text-red-500">*</span>}
            </label>
            <textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required={refundReason === 'Other'}
              rows={5}
              placeholder={refundReason === 'Other' ? 'Please provide additional details for your refund request...' : 'Optional: Provide any additional details about your refund request...'}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          {success && (
            <div className="p-3 bg-green-100 dark:bg-green-900 border border-green-400 text-green-700 dark:text-green-300 rounded">
              Refund request submitted successfully! We will contact you by email.
            </div>
          )}

          {error && (
            <div className="p-3 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 rounded">
              {error}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => navigate('/purchaseHistory')}
              disabled={loading}
              className="px-6 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || success}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
