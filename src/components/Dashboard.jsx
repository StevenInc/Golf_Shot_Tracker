import { useAuth } from '../contexts/AuthContext'
import { Link } from 'react-router-dom'

export const Dashboard = () => {
  const { user } = useAuth()

  return (
    <div>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100">
          Welcome!
        </h2>
        <p className="text-gray-600 dark:text-gray-400 mb-2">
          You're successfully logged in. This is your dashboard.
        </p>
        {user?.phone && (
          <p className="text-sm text-gray-500 dark:text-gray-500">
            Phone: {user.phone}
          </p>
        )}
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
          Quick Links
        </h3>
        <Link
          to="/profile"
          className="inline-block px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
        >
          Update Profile
        </Link>
      </div>
    </div>
  )
}
