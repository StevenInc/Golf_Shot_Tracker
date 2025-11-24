import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'

export const EditorDashboard = () => {
    const { profile } = useAuth()
    const [registrations, setRegistrations] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    useEffect(() => {
        if (profile?.is_editor) {
            fetchRegistrations()
        }
    }, [profile])

    const fetchRegistrations = async () => {
        try {
            setLoading(true)

            // 1. Fetch registrations with event details
            const { data: regs, error: regError } = await supabase
                .from('event_registrations')
                .select(`
                    *,
                    events (name)
                `)
                .eq('is_completed', false)
                .order('created_at', { ascending: false })

            if (regError) throw regError

            if (!regs || regs.length === 0) {
                setRegistrations([])
                return
            }

            // 2. Fetch user profiles for the registrations
            const userIds = [...new Set(regs.map(r => r.user_id))]
            const { data: profiles, error: profileError } = await supabase
                .from('user_profile')
                .select('id, first_name, last_name, email, phone, nick_name')
                .in('id', userIds)

            if (profileError) throw profileError

            // 3. Merge profiles into registrations
            const profileMap = new Map(profiles.map(p => [p.id, p]))
            const regsWithProfiles = regs.map(reg => ({
                ...reg,
                user_profile: profileMap.get(reg.user_id)
            }))

            setRegistrations(regsWithProfiles)
        } catch (err) {
            console.error('Error fetching registrations:', err)
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    const getUserDisplayName = (reg) => {
        const user = reg.user_profile
        if (!user) return 'Unknown User'
        return user.nick_name ||
            `${user.first_name || ''} ${user.last_name || ''}`.trim() ||
            user.email ||
            user.phone ||
            'N/A'
    }

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A'
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })
    }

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

            {loading ? (
                <div className="text-center py-8 text-gray-600 dark:text-gray-400">Loading registrations...</div>
            ) : error ? (
                <div className="p-4 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 rounded">
                    Error: {error}
                </div>
            ) : registrations.length === 0 ? (
                <div className="p-8 text-center bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                    <p className="text-gray-600 dark:text-gray-400">No incomplete event registrations found.</p>
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {registrations.map((reg) => (
                        <div key={reg.id} className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600 shadow-sm">
                            <div className="flex items-start gap-3">
                                {reg.selfie_image_url ? (
                                    <img
                                        src={reg.selfie_image_url}
                                        alt="Selfie"
                                        className="w-24 h-24 rounded-full object-cover border-2 border-gray-300 dark:border-gray-600 flex-shrink-0 bg-gray-200 dark:bg-gray-600"
                                    />
                                ) : (
                                    <div className="w-24 h-24 rounded-full bg-gray-200 dark:bg-gray-600 border-2 border-gray-300 dark:border-gray-600 flex items-center justify-center flex-shrink-0 text-gray-400 dark:text-gray-500">
                                        <span className="text-xs">No Image</span>
                                    </div>
                                )}
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-bold text-gray-900 dark:text-gray-100 break-words">
                                        {getUserDisplayName(reg)}
                                    </p>
                                    <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 mt-1">
                                        {reg.events?.name || 'Unknown Event'}
                                    </p>
                                    {reg.user_profile?.email && (
                                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 break-words truncate">
                                            {reg.user_profile.email}
                                        </p>
                                    )}
                                    {reg.user_profile?.phone && (
                                        <p className="text-xs text-gray-600 dark:text-gray-400 break-words">
                                            {reg.user_profile.phone}
                                        </p>
                                    )}
                                </div>
                            </div>
                            <div className="pt-3 mt-3 border-t border-gray-200 dark:border-gray-600">
                                <div className="flex justify-between items-center text-xs">
                                    <span className="text-gray-500 dark:text-gray-400">Registered:</span>
                                    <span className="text-gray-900 dark:text-gray-100 font-medium">
                                        {formatDate(reg.created_at)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
