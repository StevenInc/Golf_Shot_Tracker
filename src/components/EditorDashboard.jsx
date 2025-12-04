import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'

export const EditorDashboard = () => {
    const Spinner = () => (
        <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
    )

    const { profile } = useAuth()
    const [registrations, setRegistrations] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [uploading, setUploading] = useState({})
    const [notifyState, setNotifyState] = useState({})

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
                    events (name),
                    video_url,
                    image1_url,
                    video_url,
                    image1_url,
                    image2_url,
                    friendly_id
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

    const handleUpload = async (regId, field, file) => {
        if (!file) return

        try {
            setUploading(prev => ({ ...prev, [`${regId}-${field}`]: true }))

            // Create a unique file path: registration_id/field_timestamp.ext
            const fileExt = file.name.split('.').pop()
            const fileName = `${regId}/${field}_${Date.now()}.${fileExt}`

            // Upload to Supabase Storage
            const { error: uploadError } = await supabase.storage
                .from('event_uploads')
                .upload(fileName, file, { upsert: true })

            if (uploadError) throw uploadError

            // Get Public URL
            const { data: { publicUrl } } = supabase.storage
                .from('event_uploads')
                .getPublicUrl(fileName)

            // Update Database
            const { error: dbError } = await supabase
                .from('event_registrations')
                .update({ [field]: publicUrl })
                .eq('id', regId)

            if (dbError) throw dbError

            // Update Local State
            setRegistrations(prev => prev.map(r =>
                r.id === regId ? { ...r, [field]: publicUrl } : r
            ))

        } catch (err) {
            console.error('Error uploading file:', err)
            alert(`Upload failed: ${err.message}`)
        } finally {
            setUploading(prev => ({ ...prev, [`${regId}-${field}`]: false }))
        }
    }

    const handleNotify = async (regId) => {
        if (!confirm('Are you sure you want to notify the customer? This will mark the registration as completed.')) {
            return
        }

        setNotifyState(prev => ({ ...prev, [regId]: { loading: true, error: null } }))

        try {
            const response = await fetch('/api/notify-customer', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ registrationId: regId }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || 'Failed to send notification')
            }

            // Remove from list on success
            setRegistrations(prev => prev.filter(r => r.id !== regId))
            alert('Customer notified successfully!')

        } catch (err) {
            console.error('Error notifying customer:', err)
            setNotifyState(prev => ({ ...prev, [regId]: { loading: false, error: err.message } }))
            alert(`Failed to notify: ${err.message}`)
        }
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
                                <div className="grid grid-cols-1 gap-3 mb-3">
                                    {/* Video Upload */}
                                    <div className="flex items-center justify-between bg-gray-100 dark:bg-gray-800 p-2 rounded">
                                        <div className="flex items-center gap-2 overflow-hidden">
                                            <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">Video:</span>
                                            {reg.video_url ? (
                                                <a href={reg.video_url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline truncate">
                                                    View Video
                                                </a>
                                            ) : (
                                                <span className="text-xs text-gray-400">None</span>
                                            )}
                                        </div>
                                        <label className={`cursor-pointer bg-blue-600 hover:bg-blue-700 text-white text-xs px-2 py-1 rounded transition-colors flex items-center gap-1 ${uploading[`${reg.id}-video_url`] ? 'opacity-50 cursor-not-allowed' : ''}`}>
                                            {uploading[`${reg.id}-video_url`] ? <Spinner /> : 'Upload'}
                                            <input
                                                type="file"
                                                accept="video/*"
                                                className="hidden"
                                                disabled={uploading[`${reg.id}-video_url`]}
                                                onChange={(e) => handleUpload(reg.id, 'video_url', e.target.files[0])}
                                            />
                                        </label>
                                    </div>

                                    {/* Image 1 Upload */}
                                    <div className="flex items-center justify-between bg-gray-100 dark:bg-gray-800 p-2 rounded">
                                        <div className="flex items-center gap-2 overflow-hidden">
                                            <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">Pic 1:</span>
                                            {reg.image1_url ? (
                                                <a href={reg.image1_url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline truncate">
                                                    View Image
                                                </a>
                                            ) : (
                                                <span className="text-xs text-gray-400">None</span>
                                            )}
                                        </div>
                                        <label className={`cursor-pointer bg-green-600 hover:bg-green-700 text-white text-xs px-2 py-1 rounded transition-colors flex items-center gap-1 ${uploading[`${reg.id}-image1_url`] ? 'opacity-50 cursor-not-allowed' : ''}`}>
                                            {uploading[`${reg.id}-image1_url`] ? <Spinner /> : 'Upload'}
                                            <input
                                                type="file"
                                                accept="image/*"
                                                className="hidden"
                                                disabled={uploading[`${reg.id}-image1_url`]}
                                                onChange={(e) => handleUpload(reg.id, 'image1_url', e.target.files[0])}
                                            />
                                        </label>
                                    </div>

                                    {/* Image 2 Upload */}
                                    <div className="flex items-center justify-between bg-gray-100 dark:bg-gray-800 p-2 rounded">
                                        <div className="flex items-center gap-2 overflow-hidden">
                                            <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">Pic 2:</span>
                                            {reg.image2_url ? (
                                                <a href={reg.image2_url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline truncate">
                                                    View Image
                                                </a>
                                            ) : (
                                                <span className="text-xs text-gray-400">None</span>
                                            )}
                                        </div>
                                        <label className={`cursor-pointer bg-green-600 hover:bg-green-700 text-white text-xs px-2 py-1 rounded transition-colors flex items-center gap-1 ${uploading[`${reg.id}-image2_url`] ? 'opacity-50 cursor-not-allowed' : ''}`}>
                                            {uploading[`${reg.id}-image2_url`] ? <Spinner /> : 'Upload'}
                                            <input
                                                type="file"
                                                accept="image/*"
                                                className="hidden"
                                                disabled={uploading[`${reg.id}-image2_url`]}
                                                onChange={(e) => handleUpload(reg.id, 'image2_url', e.target.files[0])}
                                            />
                                        </label>
                                    </div>
                                </div>

                                <div className="flex justify-between items-center text-xs">
                                    <span className="text-gray-500 dark:text-gray-400">Registered:</span>
                                    <span className="text-gray-900 dark:text-gray-100 font-medium">
                                        {formatDate(reg.created_at)}
                                    </span>
                                </div>
                                {reg.friendly_id && (
                                    <div className="flex justify-between items-center text-xs mt-1">
                                        <span className="text-gray-500 dark:text-gray-400">ID:</span>
                                        <span className="text-gray-900 dark:text-gray-100 font-medium">
                                            #{reg.friendly_id}
                                        </span>
                                    </div>
                                )}

                                {reg.video_url && reg.image1_url && reg.image2_url && (
                                    <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-600">
                                        <button
                                            onClick={() => handleNotify(reg.id)}
                                            disabled={notifyState[reg.id]?.loading}
                                            className={`w-full py-2 px-4 rounded text-sm font-medium text-white transition-colors flex items-center justify-center gap-2
                                                ${notifyState[reg.id]?.loading
                                                    ? 'bg-gray-400 cursor-not-allowed'
                                                    : 'bg-purple-600 hover:bg-purple-700'
                                                }`}
                                        >
                                            {notifyState[reg.id]?.loading ? (
                                                <>
                                                    <Spinner />
                                                    Sending...
                                                </>
                                            ) : (
                                                'Notify Customer & Complete'
                                            )}
                                        </button>
                                        {notifyState[reg.id]?.error && (
                                            <p className="text-xs text-red-600 mt-1 text-center">
                                                {notifyState[reg.id].error}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
