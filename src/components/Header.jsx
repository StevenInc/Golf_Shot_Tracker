import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { ThemeToggle } from './ThemeToggle'

export const Header = ({ hasProfile }) => {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const isProfilePage = location.pathname === '/profile'
  const isDashboardPage = location.pathname === '/dashboard'

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  return (
    <nav className="border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/dashboard" className="text-xl font-semibold text-gray-900 dark:text-gray-100 hover:opacity-80 transition-opacity">
            NMYSG
          </Link>
          <div className="flex items-center gap-4">
            {!isProfilePage && (
               <Link
               to="/profile"
               className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
             >
               Profile
             </Link>
            )}

                {hasProfile && !isDashboardPage && (
                  <Link
                    to="/dashboard"
                    className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  >
                    Dashboard
                  </Link>
                )}



            <ThemeToggle />
            <button
              onClick={handleSignOut}
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </nav>
  )
}
