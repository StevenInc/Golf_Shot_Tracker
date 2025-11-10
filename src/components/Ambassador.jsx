import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'

export const Ambassador = () => {
  const { profile, user } = useAuth()
  const [registrations, setRegistrations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedImage, setSelectedImage] = useState(null)

  useEffect(() => {
    if (user) {
      loadPaidRegistrations()
    } else {
      setLoading(false)
    }
  }, [user])

  const loadPaidRegistrations = async () => {
    try {
      setLoading(true)
      setError(null)

      // Query event_registrations where payment_status = 'paid' or 'Checked_In'
      // This is the source of truth for paid registrations
      // Exclude archived registrations
      const { data, error: fetchError } = await supabase
        .from('event_registrations')
        .select(`
          id,
          user_id,
          course_id,
          event_id,
          payment_intent_id,
          payment_status,
          updated_at,
          nickname,
          selfie_image_url,
          is_archived,
          course!course_id (
            id,
            name
          ),
          events!event_id (
            id,
            name,
            price
          )
        `)
        .in('payment_status', ['paid', 'Checked_In'])
        .eq('is_archived', false)
        .order('updated_at', { ascending: false })

      if (fetchError) throw fetchError

      // Fetch user profiles separately
      if (data && data.length > 0) {
        const userIds = [...new Set(data.map(r => r.user_id))]
        const { data: profiles, error: profileError } = await supabase
          .from('user_profile')
          .select('id, nick_name, first_name, last_name, email, phone')
          .in('id', userIds)

        if (profileError) {
          console.error('Error fetching user profiles:', profileError)
        } else {
          // Merge user profile data into registrations
          const profileMap = new Map(profiles?.map(p => [p.id, p]) || [])
          data.forEach(registration => {
            registration.user_profile = profileMap.get(registration.user_id) || null
          })
        }

        // Try to get payment_date from payment_history if available
        const paymentIntentIds = data
          .map(r => r.payment_intent_id)
          .filter(id => id != null)

        if (paymentIntentIds.length > 0) {
          const { data: paymentHistory, error: phError } = await supabase
            .from('payment_history')
            .select('payment_intent_id, payment_date, amount_paid')
            .in('payment_intent_id', paymentIntentIds)

          if (!phError && paymentHistory) {
            const phMap = new Map(
              paymentHistory.map(ph => [ph.payment_intent_id, ph])
            )
            data.forEach(registration => {
              if (registration.payment_intent_id) {
                const ph = phMap.get(registration.payment_intent_id)
                if (ph) {
                  registration.payment_date = ph.payment_date
                  registration.amount_paid = ph.amount_paid
                } else {
                  // Fallback to updated_at and event price if no payment_history
                  registration.payment_date = registration.updated_at
                  registration.amount_paid = registration.events?.price || 0
                }
              } else {
                // Fallback to updated_at and event price
                registration.payment_date = registration.updated_at
                registration.amount_paid = registration.events?.price || 0
              }
            })
          } else {
            // If payment_history query fails, use updated_at and event price as fallback
            data.forEach(registration => {
              registration.payment_date = registration.updated_at
              registration.amount_paid = registration.events?.price || 0
            })
          }
        } else {
          // No payment_intent_ids, use updated_at and event price as fallback
          data.forEach(registration => {
            registration.payment_date = registration.updated_at
            registration.amount_paid = registration.events?.price || 0
          })
        }
      }

      // Sort by payment_date (most recent first) after all data is merged
      if (data && data.length > 0) {
        data.sort((a, b) => {
          const dateA = new Date(a.payment_date || a.updated_at)
          const dateB = new Date(b.payment_date || b.updated_at)
          return dateB - dateA // Descending order (most recent first)
        })
      }

      setRegistrations(data || [])
    } catch (err) {
      console.error('Error loading paid registrations:', err)
      setError('Failed to load paid registrations. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const handleCheckIn = async (registrationId) => {
    try {
      const { error: updateError } = await supabase
        .from('event_registrations')
        .update({
          payment_status: 'Checked_In',
          updated_at: new Date().toISOString()
        })
        .eq('id', registrationId)

      if (updateError) {
        console.error('Error checking in:', updateError)
        setError('Failed to check in. Please try again.')
        return
      }

      // Update local state to reflect the change
      setRegistrations(prevRegistrations =>
        prevRegistrations.map(reg =>
          reg.id === registrationId
            ? { ...reg, payment_status: 'Checked_In' }
            : reg
        )
      )
    } catch (err) {
      console.error('Error checking in:', err)
      setError('Failed to check in. Please try again.')
    }
  }

  const handleUndoCheckIn = async (registrationId) => {
    try {
      const { error: updateError } = await supabase
        .from('event_registrations')
        .update({
          payment_status: 'paid',
          updated_at: new Date().toISOString()
        })
        .eq('id', registrationId)

      if (updateError) {
        console.error('Error undoing check-in:', updateError)
        setError('Failed to undo check-in. Please try again.')
        return
      }

      // Update local state to reflect the change
      setRegistrations(prevRegistrations =>
        prevRegistrations.map(reg =>
          reg.id === registrationId
            ? { ...reg, payment_status: 'paid' }
            : reg
        )
      )
    } catch (err) {
      console.error('Error undoing check-in:', err)
      setError('Failed to undo check-in. Please try again.')
    }
  }

  const handleArchive = async (registrationId) => {
    try {
      const { error: updateError } = await supabase
        .from('event_registrations')
        .update({
          is_archived: true,
          updated_at: new Date().toISOString()
        })
        .eq('id', registrationId)

      if (updateError) {
        console.error('Error archiving:', updateError)
        setError('Failed to archive. Please try again.')
        return
      }

      // Remove from local state (archived registrations are filtered out)
      setRegistrations(prevRegistrations =>
        prevRegistrations.filter(reg => reg.id !== registrationId)
      )
    } catch (err) {
      console.error('Error archiving:', err)
      setError('Failed to archive. Please try again.')
    }
  }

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
          All Paid Event Registrations
        </h3>

        {loading && (
          <div className="text-center py-8">
            <p className="text-gray-600 dark:text-gray-400">Loading registrations...</p>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 rounded">
            {error}
          </div>
        )}

        {!loading && !error && registrations.length === 0 && (
          <p className="text-gray-600 dark:text-gray-400">
            No paid registrations found.
          </p>
        )}

        {!loading && !error && registrations.length > 0 && (
          <>
            {/* Mobile/Tablet Card Layout */}
            <div className="lg:hidden space-y-4">
              {registrations.map((registration) => (
                <div
                  key={registration.id}
                  className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-start gap-3 flex-1">
                      {registration.selfie_image_url && (
                        <img
                          src={registration.selfie_image_url}
                          alt="Profile"
                          className="w-24 h-24 rounded-full object-cover border-2 border-gray-300 dark:border-gray-600 flex-shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
                          onClick={() => setSelectedImage(registration.selfie_image_url)}
                          onError={(e) => {
                            e.target.style.display = 'none'
                          }}
                        />
                      )}
                      <div>
                        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                          {registration.events?.name || 'N/A'}
                        </p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                          {registration.course?.name || 'N/A'}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          {registration.nickname ||
                           registration.user_profile?.nick_name ||
                           `${registration.user_profile?.first_name || ''} ${registration.user_profile?.last_name || ''}`.trim() ||
                           'N/A'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                        {formatCurrency(registration.amount_paid)}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2 pt-3 border-t border-gray-200 dark:border-gray-600">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-500 dark:text-gray-400">Date:</span>
                      <span className="text-xs text-gray-900 dark:text-gray-100">
                        {formatDate(registration.payment_date)}
                      </span>
                    </div>
                    {registration.user_profile?.email && (
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-gray-500 dark:text-gray-400">Email:</span>
                        <span className="text-xs text-gray-900 dark:text-gray-100">
                          {registration.user_profile.email}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between items-center pt-2 gap-2">
                      {registration.payment_status === 'paid' ? (
                        <button
                          onClick={() => handleCheckIn(registration.id)}
                          className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-md transition-colors"
                        >
                          Check In
                        </button>
                      ) : registration.payment_status === 'Checked_In' ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleUndoCheckIn(registration.id)}
                            className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-sm font-medium rounded-md transition-colors"
                          >
                            Undo Check In
                          </button>
                          <button
                            onClick={() => handleArchive(registration.id)}
                            className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white text-sm font-medium rounded-md transition-colors"
                          >
                            Archive
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table Layout */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Paid Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      User
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Course
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Event
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Payment ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {registrations.map((registration) => (
                    <tr key={registration.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                        {formatDate(registration.payment_date)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                        <div className="flex items-center gap-3">
                          {registration.selfie_image_url && (
                            <img
                              src={registration.selfie_image_url}
                              alt="Profile"
                              className="w-20 h-20 rounded-full object-cover border-2 border-gray-300 dark:border-gray-600 flex-shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
                              onClick={() => setSelectedImage(registration.selfie_image_url)}
                              onError={(e) => {
                                e.target.style.display = 'none'
                              }}
                            />
                          )}
                          <div>
                            <div className="font-medium">
                              {registration.nickname ||
                               registration.user_profile?.nick_name ||
                               `${registration.user_profile?.first_name || ''} ${registration.user_profile?.last_name || ''}`.trim() ||
                               'N/A'}
                            </div>
                            {registration.user_profile?.email && (
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                {registration.user_profile.email}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                        {registration.course?.name || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                        {registration.events?.name || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                        {formatCurrency(registration.amount_paid)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 font-mono">
                        {registration.payment_intent_id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {registration.payment_status === 'paid' ? (
                          <button
                            onClick={() => handleCheckIn(registration.id)}
                            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-md transition-colors"
                          >
                            Check In
                          </button>
                        ) : registration.payment_status === 'Checked_In' ? (
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleUndoCheckIn(registration.id)}
                              className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-sm font-medium rounded-md transition-colors"
                            >
                              Undo Check In
                            </button>
                            <button
                              onClick={() => handleArchive(registration.id)}
                              className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white text-sm font-medium rounded-md transition-colors"
                            >
                              Archive
                            </button>
                          </div>
                        ) : (
                          <span className="text-gray-500 dark:text-gray-400">
                            {registration.payment_status}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Image Modal */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-75 p-4"
          onClick={() => setSelectedImage(null)}
        >
          <div className="relative max-w-4xl max-h-full">
            <button
              className="absolute top-4 right-4 text-white hover:text-gray-300 text-4xl font-bold z-10 bg-black bg-opacity-50 rounded-full w-10 h-10 flex items-center justify-center"
              onClick={() => setSelectedImage(null)}
              aria-label="Close modal"
            >
              ×
            </button>
            <img
              src={selectedImage}
              alt="Profile"
              className="max-w-full max-h-[90vh] rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </div>
  )
}
