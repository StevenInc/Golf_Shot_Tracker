import { useLocation, Link, Navigate } from 'react-router-dom'
import { ThemeToggle } from './ThemeToggle'
import logo from '../assets/images/NMYSG_logo.png'

export const TicketConfirmation = () => {
    const location = useLocation()
    const { ticketId } = location.state || {}

    if (!ticketId) {
        return <Navigate to="/help" replace />
    }

    return (
        <div className="min-h-screen bg-white dark:bg-gray-900">
            {/* Header */}
            <header className="bg-white dark:bg-gray-800 shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <div className="flex justify-between items-center">
                        <Link to="/" className="flex items-center">
                            <img
                                src={logo}
                                alt="NMYSG Logo"
                                className="h-10 md:h-12 object-contain"
                            />
                        </Link>
                        <ThemeToggle />
                    </div>
                </div>
            </header>

            <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 text-center">
                    <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100 dark:bg-green-900 mb-6">
                        <svg
                            className="h-10 w-10 text-green-600 dark:text-green-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M5 13l4 4L19 7"
                            />
                        </svg>
                    </div>

                    <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-4">
                        Ticket Submitted!
                    </h1>

                    <p className="text-xl text-gray-700 dark:text-gray-300 mb-8">
                        Your support ticket number is <span className="font-bold text-blue-600 dark:text-blue-400">#{ticketId}</span>.
                        <br />
                        Someone will be in touch.
                    </p>

                    <Link
                        to="/"
                        className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
                    >
                        Back to Home
                    </Link>
                </div>
            </main>
        </div>
    )
}
