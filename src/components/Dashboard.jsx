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

  const [enableJackpot, setEnableJackpot] = useState(true);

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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Link
            to="/eventSignup"
            className="group relative bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg p-6 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold mb-2">Event Signup</h3>
                <p className="text-blue-100">Sign up for upcoming events</p>
              </div>
              <svg
                className="w-8 h-8 transform group-hover:translate-x-1 transition-transform"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </div>
          </Link>
          <Link
            to="/purchaseHistory"
            className="group relative bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg p-6 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold mb-2">Purchase History</h3>
                <p className="text-green-100">View your purchase history</p>
              </div>
              <svg
                className="w-8 h-8 transform group-hover:translate-x-1 transition-transform"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </div>
          </Link>
          <Link
            to="/myContent"
            className="group relative bg-orange-600 hover:bg-orange-700 text-white font-medium rounded-lg p-6 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold mb-2">My Content</h3>
                <p className="text-orange-100">View your photos and videos</p>
              </div>
              <svg
                className="w-8 h-8 transform group-hover:translate-x-1 transition-transform"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </Link>
          <Link
            to="/help"
            className="group relative bg-gray-600 hover:bg-gray-700 text-white font-medium rounded-lg p-6 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold mb-2">Help / About Us</h3>
                <p className="text-gray-100">Learn more about NMYSG</p>
              </div>
              <svg
                className="w-8 h-8 transform group-hover:translate-x-1 transition-transform"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </Link>
          {profile?.isambassador && (
            <Link
              to="/ambassador"
              className="group relative bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg p-6 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold mb-2">Ambassador Dashboard</h3>
                  <p className="text-purple-100">Access ambassador tools</p>
                </div>
                <svg
                  className="w-8 h-8 transform group-hover:translate-x-1 transition-transform"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </div>
            </Link>
          )}
          {profile?.isadmin && (
            <Link
              to="/admin"
              className="group relative bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg p-6 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold mb-2">Admin</h3>
                  <p className="text-red-100">Access admin panel</p>
                </div>
                <svg
                  className="w-8 h-8 transform group-hover:translate-x-1 transition-transform"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </div>
            </Link>
          )}
          {profile?.is_editor && (
            <Link
              to="/editor"
              className="group relative bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg p-6 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold mb-2">Editor</h3>
                  <p className="text-indigo-100">Access editor dashboard</p>
                </div>
                <svg
                  className="w-8 h-8 transform group-hover:translate-x-1 transition-transform"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </div>
            </Link>
          )}
          {enableJackpot && (
            <div
              key="jackpot-button"
              className="group relative bg-gray-400 dark:bg-gray-600 text-white font-medium rounded-lg p-6 shadow-lg opacity-75 cursor-not-allowed"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold mb-2">Jackpot</h3>
                  <p className="text-gray-200 dark:text-gray-300">Coming Soon</p>
                </div>
                <svg
                  className="w-8 h-8"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          )}
          <div
            key="network-button"
            className="group relative bg-gray-400 dark:bg-gray-600 text-white font-medium rounded-lg p-6 shadow-lg opacity-75 cursor-not-allowed"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold mb-2">NMYSG Network</h3>
                <p className="text-gray-200 dark:text-gray-300">Coming Soon</p>
              </div>
              <svg
                className="w-8 h-8"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
