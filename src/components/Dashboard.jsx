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
        <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
          Main Menu:
            <Link
              to="/eventSignup"
              className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200"
            >
              Event Signup
            </Link>
            <Link
              to="/purchaseHistory"
              className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200"
            >
              Purchase History
            </Link>
        </h3>

      </div>
    </div>
  )
}
