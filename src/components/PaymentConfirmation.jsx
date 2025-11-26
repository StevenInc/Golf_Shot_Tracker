import { useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'

export const PaymentConfirmation = () => {
  const navigate = useNavigate()
  const location = useLocation()
  // Handle both nested and direct state structures
  const registrationData = location.state?.registrationData || location.state

  useEffect(() => {
    if (!registrationData) {
      navigate('/eventSignup')
    }
  }, [registrationData, navigate])

  if (!registrationData) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 max-w-md w-full text-center">
        <div className="mb-6">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 dark:bg-green-900 mb-4">
            <svg className="h-6 w-6 text-green-600 dark:text-green-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-gray-100">
            Payment Confirmed!
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Your registration for {registrationData.eventName || 'the event'} is complete.
          </p>
        </div>

        <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg text-left">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Event</p>
          <p className="text-gray-900 dark:text-gray-100 font-medium">{registrationData.eventName || 'N/A'}</p>

          {registrationData.friendlyId && (
            <>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1 mt-3">Registration ID</p>
              <p className="text-gray-900 dark:text-gray-100 font-medium">#{registrationData.friendlyId}</p>
            </>
          )}

          <p className="text-sm text-gray-600 dark:text-gray-400 mb-1 mt-3">Course</p>
          <p className="text-gray-900 dark:text-gray-100 font-medium">{registrationData.courseName || 'N/A'}</p>

          <p className="text-sm text-gray-600 dark:text-gray-400 mb-1 mt-3">Amount Paid</p>
          <p className="text-gray-900 dark:text-gray-100 font-medium">${registrationData.eventPrice || '0.00'}</p>
        </div>

        <button
          onClick={() => navigate('/dashboard')}
          className="w-full px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors"
        >
          Return to Dashboard
        </button>
      </div>
    </div>
  )
}
