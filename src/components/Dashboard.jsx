import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { Link, useLocation } from 'react-router-dom'

export const Dashboard = () => {
  const { user, profile } = useAuth()
  const location = useLocation()
  const [paymentSuccess, setPaymentSuccess] = useState(false)
  const [paymentDetails, setPaymentDetails] = useState(null)

  useEffect(() => {
    if (location.state?.paymentSuccess) {
      setPaymentSuccess(true)
      setPaymentDetails(location.state)
      // Clear the state to avoid showing message on refresh
      window.history.replaceState({}, document.title)
    }
  }, [location.state])

  return (
    <div>
      {paymentSuccess && paymentDetails && (
        <div className="mb-6 p-4 bg-green-100 dark:bg-green-900 border border-green-400 text-green-700 dark:text-green-300 rounded-lg">
          <div className="flex items-start">
            <svg className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <div>
              <h3 className="font-semibold mb-1">Payment Successful!</h3>
              <p className="text-sm">
                Your {paymentDetails.plan} membership for ${paymentDetails.amount} has been confirmed.
              </p>
            </div>
          </div>
        </div>
      )}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100">
          Welcome{profile?.nick_name ? `, ${profile.nick_name}` : ''}!
        </h2>
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">
          Main Menu:
        </h3>
        <div className="flex flex-col gap-3">
          <Link
            to="/eventSignup"
            className="w-full md:w-72 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-center transition-colors"
          >
            Event Signup
          </Link>
          <Link
            to="/purchaseHistory"
            className="w-full md:w-72 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-center transition-colors"
          >
            Purchase History
          </Link>
        </div>
      </div>
    </div>
  )
}
