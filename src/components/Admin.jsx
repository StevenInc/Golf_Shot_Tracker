import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { Navigate } from 'react-router-dom'

export const Admin = () => {
  const { profile, user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center">
        <div className="text-gray-900 dark:text-gray-100">Loading...</div>
      </div>
    )
  }

  // Redirect if user is not an admin
  if (!user || !profile?.isadmin) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100">
          Admin Dashboard
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Welcome to the admin panel. Administrative tools and features will be available here.
        </p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">
          Admin Features
        </h3>
        <p className="text-gray-600 dark:text-gray-400">
          Admin functionality coming soon...
        </p>
      </div>
    </div>
  )
}
