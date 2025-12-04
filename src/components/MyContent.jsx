import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { getOptimizedImageUrl } from '../lib/imageUtils'

export const MyContent = () => {
  const { profile, user } = useAuth()
  const navigate = useNavigate()
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (user) {
      loadPaymentHistory()
    } else {
      setLoading(false)
    }
  }, [user])

  const loadPaymentHistory = async () => {
    try {
      setLoading(true)
      setError(null)

      const { data: paymentsData, error: fetchError } = await supabase
        .from('payment_history')
        .select(`
          id,
          course_id,
          event_id,
          payment_intent_id,
          amount_paid,
          payment_date,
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
        .eq('user_id', user.id)
        .order('payment_date', { ascending: false })

      if (fetchError) throw fetchError

      // Fetch friendly_ids and media from event_registrations
      const { data: registrationsData, error: regError } = await supabase
        .from('event_registrations')
        .select('payment_intent_id, friendly_id, video_url, image1_url, image2_url')
        .eq('user_id', user.id)

      if (regError) throw regError

      // Create a map of payment_intent_id -> registration details
      const registrationMap = {}
      if (registrationsData) {
        registrationsData.forEach(reg => {
          if (reg.payment_intent_id) {
            registrationMap[reg.payment_intent_id] = reg
          }
        })
      }

      // Merge registration details into payments
      const mergedPayments = (paymentsData || []).map(payment => {
        const reg = registrationMap[payment.payment_intent_id] || {}
        return {
          ...payment,
          friendly_id: reg.friendly_id,
          video_url: reg.video_url,
          image1_url: reg.image1_url,
          image2_url: reg.image2_url
        }
      }).filter(payment => {
        // Only display events that have had the video and pictures uploaded
        return payment.video_url && (payment.image1_url || payment.image2_url)
      })

      setPayments(mergedPayments)
    } catch (err) {
      console.error('Error loading payment history:', err)
      setError('Failed to load payment history. Please try again.')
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

  const [downloading, setDownloading] = useState({})

  const handleRefundClick = (payment) => {
    navigate('/refund', { state: { paymentData: payment } })
  }

  const handleDownloadAll = async (payment) => {
    if (downloading[payment.id]) return

    try {
      setDownloading(prev => ({ ...prev, [payment.id]: true }))

      const files = [
        { url: payment.video_url, name: `video_${payment.friendly_id || payment.id}.mp4` },
        { url: payment.image1_url, name: `image1_${payment.friendly_id || payment.id}.jpg` },
        { url: payment.image2_url, name: `image2_${payment.friendly_id || payment.id}.jpg` }
      ].filter(f => f.url)

      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        try {
          const response = await fetch(file.url)
          const blob = await response.blob()
          const url = window.URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = url
          link.download = file.name
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
          window.URL.revokeObjectURL(url)

          // Add a small delay between downloads
          if (i < files.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 500))
          }
        } catch (err) {
          console.error('Error downloading file:', err)
          // Fallback to opening in new tab
          window.open(file.url, '_blank')
        }
      }
    } finally {
      setDownloading(prev => ({ ...prev, [payment.id]: false }))
    }
  }

  // Spinner SVG
  const Spinner = () => (
    <svg className="animate-spin h-4 w-4 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  )

  // Refund icon SVG
  const RefundIcon = () => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-5 w-5"
      viewBox="0 0 20 20"
      fill="currentColor"
    >
      <path
        fillRule="evenodd"
        d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z"
        clipRule="evenodd"
      />
    </svg>
  )

  // Download icon SVG
  const DownloadIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
    </svg>
  )

  return (
    <div>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100">
          My Content
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Welcome{profile?.nick_name ? `, ${profile.nick_name}` : ''}!
          <div>View your content here.</div>
        </p>
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">
          Your Content
        </h3>

        {loading && (
          <div className="text-center py-8">
            <p className="text-gray-600 dark:text-gray-400">Loading payment history...</p>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 rounded">
            {error}
          </div>
        )}

        {!loading && !error && payments.length === 0 && (
          <p className="text-gray-600 dark:text-gray-400">
            You don't have any content yet. Content will appear here once your videos and photos are uploaded.
          </p>
        )}

        {!loading && !error && payments.length > 0 && (
          <>
            {/* Mobile/Tablet Card Layout */}
            <div className="lg:hidden space-y-4">
              {payments.map((payment) => (
                <div
                  key={payment.id}
                  className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {payment.events?.name || 'N/A'}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        {payment.course?.name || 'N/A'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                        {formatCurrency(payment.amount_paid)}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2 pt-3 border-t border-gray-200 dark:border-gray-600">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-500 dark:text-gray-400">Date:</span>
                      <span className="text-xs text-gray-900 dark:text-gray-100">
                        {formatDate(payment.payment_date)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-500 dark:text-gray-400">Registration ID:</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400 font-mono break-all">
                        {payment.friendly_id || payment.payment_intent_id}
                      </span>
                    </div>
                  </div>

                  {/* Media Section */}
                  {(payment.video_url || payment.image1_url || payment.image2_url) && (
                    <div className="pt-3 border-t border-gray-200 dark:border-gray-600">
                      <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">Event Media:</p>
                      <div className="grid grid-cols-3 gap-2">
                        {payment.image1_url && (
                          <a href={payment.image1_url} target="_blank" rel="noopener noreferrer">
                            <img
                              src={getOptimizedImageUrl(payment.image1_url)}
                              alt="Event Image 1"
                              className="w-full h-20 object-cover rounded border border-gray-300 dark:border-gray-600 hover:opacity-80 transition-opacity"
                            />
                          </a>
                        )}
                        {payment.image2_url && (
                          <a href={payment.image2_url} target="_blank" rel="noopener noreferrer">
                            <img
                              src={getOptimizedImageUrl(payment.image2_url)}
                              alt="Event Image 2"
                              className="w-full h-20 object-cover rounded border border-gray-300 dark:border-gray-600 hover:opacity-80 transition-opacity"
                            />
                          </a>
                        )}
                        {payment.video_url && (
                          <a
                            href={payment.video_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="relative flex flex-col items-center justify-center w-full h-20 bg-gradient-to-br from-purple-500 to-blue-600 rounded border border-purple-400 dark:border-purple-600 hover:from-purple-600 hover:to-blue-700 transition-all shadow-sm"
                          >
                            <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M8 5v14l11-7z" />
                            </svg>
                            <span className="text-[10px] font-bold text-white mt-0.5">VIDEO</span>
                          </a>
                        )}
                      </div>
                      {(payment.video_url || payment.image1_url || payment.image2_url) && (
                        <div className="mt-3">
                          <button
                            onClick={() => handleDownloadAll(payment)}
                            disabled={downloading[payment.id]}
                            className={`flex items-center gap-2 text-xs font-medium transition-colors ${downloading[payment.id]
                              ? 'text-gray-400 cursor-not-allowed'
                              : 'text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300'
                              }`}
                          >
                            {downloading[payment.id] ? <Spinner /> : <DownloadIcon />}
                            <span>{downloading[payment.id] ? 'Downloading...' : 'Download All'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="pt-3 border-t border-gray-200 dark:border-gray-600">
                    <button
                      onClick={() => handleRefundClick(payment)}
                      className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
                      title="Request Refund"
                    >
                      <RefundIcon />
                      <span>Request Refund</span>
                    </button>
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
                      Date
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
                      Registration ID
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {payments.map((payment) => (
                    <tr key={payment.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                        {formatDate(payment.payment_date)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                        {payment.course?.name || 'N/A'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">
                        <div>{payment.events?.name || 'N/A'}</div>
                        {(payment.video_url || payment.image1_url || payment.image2_url) && (
                          <div className="flex gap-2 mt-2">
                            {payment.image1_url && (
                              <a href={payment.image1_url} target="_blank" rel="noopener noreferrer">
                                <img
                                  src={getOptimizedImageUrl(payment.image1_url)}
                                  alt="Event Image 1"
                                  className="w-16 h-16 object-cover rounded border border-gray-300 dark:border-gray-600 hover:opacity-80 transition-opacity"
                                />
                              </a>
                            )}
                            {payment.image2_url && (
                              <a href={payment.image2_url} target="_blank" rel="noopener noreferrer">
                                <img
                                  src={getOptimizedImageUrl(payment.image2_url)}
                                  alt="Event Image 2"
                                  className="w-16 h-16 object-cover rounded border border-gray-300 dark:border-gray-600 hover:opacity-80 transition-opacity"
                                />
                              </a>
                            )}
                            {payment.video_url && (
                              <a
                                href={payment.video_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="relative flex flex-col items-center justify-center w-16 h-16 bg-gradient-to-br from-purple-500 to-blue-600 rounded border border-purple-400 dark:border-purple-600 hover:from-purple-600 hover:to-blue-700 transition-all shadow-sm"
                                title="View Video"
                              >
                                <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 24 24">
                                  <path d="M8 5v14l11-7z" />
                                </svg>
                                <span className="text-[9px] font-bold text-white">VIDEO</span>
                              </a>
                            )}
                          </div>
                        )}
                        {(payment.video_url || payment.image1_url || payment.image2_url) && (
                          <div className="mt-2">
                            <button
                              onClick={() => handleDownloadAll(payment)}
                              disabled={downloading[payment.id]}
                              className={`flex items-center gap-1 text-xs font-medium transition-colors ${downloading[payment.id]
                                ? 'text-gray-400 cursor-not-allowed'
                                : 'text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300'
                                }`}
                            >
                              {downloading[payment.id] ? <Spinner /> : <DownloadIcon />}
                              <span>{downloading[payment.id] ? 'Downloading...' : 'Download All'}</span>
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                        {formatCurrency(payment.amount_paid)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 font-mono">
                        {payment.friendly_id || payment.payment_intent_id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => handleRefundClick(payment)}
                          className="inline-flex items-center justify-center p-2 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                          title="Request Refund"
                        >
                          <RefundIcon />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
