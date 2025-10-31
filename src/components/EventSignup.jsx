import { useAuth } from '../contexts/AuthContext'

export const EventSignup = () => {
  const { profile } = useAuth()

  return (
    <div>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100">
          Event Signup
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Welcome{profile?.nick_name ? `, ${profile.nick_name}` : ''}! This is where you can sign up for events.
        </p>
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">
          Available Events
        </h3>
        <p className="text-gray-600 dark:text-gray-400">
          Event listings will appear here.
        </p>
      </div>
    </div>
  )
}
