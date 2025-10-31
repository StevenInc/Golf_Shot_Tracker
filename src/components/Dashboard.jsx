import { useAuth } from '../contexts/AuthContext'
import { Link } from 'react-router-dom'

export const Dashboard = () => {
  const { user, profile } = useAuth()

  return (
    <div>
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
