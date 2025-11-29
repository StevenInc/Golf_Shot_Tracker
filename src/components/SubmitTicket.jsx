import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { ThemeToggle } from './ThemeToggle'
import logo from '../assets/images/NMYSG_logo.png'

export const SubmitTicket = () => {
    const navigate = useNavigate()
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)
    const [formData, setFormData] = useState({
        name: '',
        phone_number: '',
        problem: ''
    })

    const handleChange = (e) => {
        const { name, value } = e.target
        setFormData(prev => ({
            ...prev,
            [name]: value
        }))
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        setError(null)

        try {
            const { data, error: submitError } = await supabase
                .from('help_tickets')
                .insert([
                    {
                        name: formData.name,
                        phone_number: formData.phone_number,
                        problem: formData.problem
                    }
                ])
                .select()

            if (submitError) throw submitError

            if (data && data[0]) {
                // Notify admins asynchronously (don't block navigation)
                fetch('/api/notify-admins', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        id: data[0].id,
                        name: formData.name,
                        phone: formData.phone_number,
                        problem: formData.problem
                    }),
                }).catch(err => console.error('Failed to notify admins:', err))

                navigate('/ticket-confirmation', { state: { ticketId: data[0].id } })
            } else {
                // Fallback if for some reason data isn't returned but no error
                alert('Ticket submitted successfully!')
                navigate('/help')
            }
        } catch (err) {
            console.error('Error submitting ticket:', err)
            setError('Failed to submit ticket. Please try again.')
        } finally {
            setLoading(false)
        }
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

            <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8">
                    <div className="mb-6">
                        <Link
                            to="/help"
                            className="inline-flex items-center text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 mb-4"
                        >
                            <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                            </svg>
                            Back to Help
                        </Link>
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                            Submit a Help Ticket
                        </h1>
                        <p className="mt-2 text-gray-600 dark:text-gray-400">
                            Please fill out the form below and we'll get back to you as soon as possible.
                        </p>
                    </div>

                    {error && (
                        <div className="mb-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded relative">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                                Name <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                id="name"
                                name="name"
                                required
                                maxLength={50}
                                value={formData.name}
                                onChange={handleChange}
                                className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:text-white sm:text-sm p-2 border"
                                placeholder="Your Name"
                            />
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 text-right">
                                {formData.name.length}/50
                            </p>
                        </div>

                        <div>
                            <label htmlFor="phone_number" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                                Phone Number <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="tel"
                                id="phone_number"
                                name="phone_number"
                                required
                                value={formData.phone_number}
                                onChange={handleChange}
                                className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:text-white sm:text-sm p-2 border"
                                placeholder="(555) 555-5555"
                            />
                        </div>

                        <div>
                            <label htmlFor="problem" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                                Describe the Problem <span className="text-red-500">*</span>
                            </label>
                            <textarea
                                id="problem"
                                name="problem"
                                required
                                maxLength={10000}
                                rows={6}
                                value={formData.problem}
                                onChange={handleChange}
                                className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:text-white sm:text-sm p-2 border"
                                placeholder="Please describe your issue in detail..."
                            />
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 text-right">
                                {formData.problem.length}/10000
                            </p>
                        </div>

                        <div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {loading ? 'Submitting...' : 'Submit Ticket'}
                            </button>
                        </div>
                    </form>
                </div>
            </main>
        </div>
    )
}
