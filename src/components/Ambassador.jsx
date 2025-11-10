import { useAuth } from '../contexts/AuthContext'

export const Ambassador = () => {
  const { profile } = useAuth()

  return (
    <div>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100">
          Ambassador Dashboard
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Welcome{profile?.nick_name ? `, ${profile.nick_name}` : ''}!
          <div>This is your ambassador dashboard where you can access ambassador-specific tools and features.</div>
        </p>
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">
          Ambassador Tools
        </h3>
        <p className="text-gray-600 dark:text-gray-400">
          Ambassador features will be available here.
        </p>
      </div>
    </div>
  )
}
