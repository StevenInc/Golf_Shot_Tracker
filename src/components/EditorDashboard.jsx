import React from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export const EditorDashboard = () => {
    const { profile } = useAuth()

    if (!profile?.is_editor) {
        return (
            <div className="p-6 text-center">
                <h2 className="text-2xl font-bold text-red-600">Access Denied</h2>
                <p className="mt-2 text-gray-600">You do not have permission to view this page.</p>
                <Link to="/dashboard" className="mt-4 inline-block text-blue-600 hover:underline">
                    Return to Dashboard
                </Link>
            </div>
        )
    }

    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    Editor Dashboard
                </h2>
                <Link
                    to="/dashboard"
                    className="text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                >
                    Back to Main Dashboard
                </Link>
            </div>

            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                <p className="text-gray-700 dark:text-gray-300">
                    Welcome to the Editor Dashboard. This area is restricted to editors.
                </p>
                {/* Editor functionality will be added here */}
            </div>
        </div>
    )
}
