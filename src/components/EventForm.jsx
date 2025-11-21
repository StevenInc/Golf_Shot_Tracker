import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { CustomSelect } from './CustomSelect'

export const EventForm = () => {
  const { profile, user, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const eventData = location.state?.eventData || null
  const isEditMode = !!eventData

  const [courses, setCourses] = useState([])
  const [courseId, setCourseId] = useState('')
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [description, setDescription] = useState('')
  const [expirationDate, setExpirationDate] = useState('')
  const [expirationTime, setExpirationTime] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingCourses, setLoadingCourses] = useState(true)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)
  const [showCourseModal, setShowCourseModal] = useState(false)
  const [newCourseName, setNewCourseName] = useState('')
  const [creatingCourse, setCreatingCourse] = useState(false)

  // Format number to dollar format (e.g., 10.5 -> "$10.50")
  const formatCurrency = (value) => {
    if (!value && value !== 0) return ''
    // Remove all non-numeric characters except decimal point
    const numericValue = value.toString().replace(/[^\d.]/g, '')
    if (!numericValue) return ''
    const num = parseFloat(numericValue)
    if (isNaN(num)) return ''
    // Format to 2 decimal places
    return `$${num.toFixed(2)}`
  }

  // Parse dollar format to number (e.g., "$10.50" -> 10.5)
  const parseCurrency = (value) => {
    if (!value) return ''
    // Remove dollar sign, commas, and spaces
    const numericValue = value.toString().replace(/[$,\s]/g, '')
    return numericValue
  }

  // Redirect if user is not an admin
  if (!authLoading && (!user || !profile?.isadmin)) {
    return <Navigate to="/dashboard" replace />
  }

  // Load courses on mount
  useEffect(() => {
    loadCourses()
  }, [])

  // Load event data if in edit mode
  useEffect(() => {
    if (eventData && courses.length > 0) {
      setCourseId(eventData.course_id || '')
      setName(eventData.name || '')
      setPrice(eventData.price ? formatCurrency(eventData.price) : '')
      setDescription(eventData.description || '')

      // Parse expiration_date if it exists
      if (eventData.expiration_date) {
        try {
          const expiration = new Date(eventData.expiration_date)
          // Check if date is valid
          if (!isNaN(expiration.getTime())) {
            // Convert to local timezone for date input (YYYY-MM-DD)
            const year = expiration.getFullYear()
            const month = String(expiration.getMonth() + 1).padStart(2, '0')
            const day = String(expiration.getDate()).padStart(2, '0')
            const localDate = `${year}-${month}-${day}`
            // Convert to local timezone for time input (HH:mm)
            const hours = String(expiration.getHours()).padStart(2, '0')
            const minutes = String(expiration.getMinutes()).padStart(2, '0')
            const localTime = `${hours}:${minutes}`
            setExpirationDate(localDate)
            setExpirationTime(localTime)
          } else {
            // Reset if invalid date
            setExpirationDate('')
            setExpirationTime('')
          }
        } catch (err) {
          console.error('Error parsing expiration date:', err)
          setExpirationDate('')
          setExpirationTime('')
        }
      } else {
        // Reset if no expiration_date
        setExpirationDate('')
        setExpirationTime('')
      }
    }
  }, [eventData, courses])

  const loadCourses = async () => {
    try {
      setLoadingCourses(true)
      const { data, error } = await supabase
        .from('course')
        .select('*')
        .order('name')

      if (error) throw error
      setCourses(data || [])
    } catch (err) {
      console.error('Error loading courses:', err)
      setError('Failed to load courses. Please refresh the page.')
    } finally {
      setLoadingCourses(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setSuccess(false)

    // Validation
    if (!courseId) {
      setError('Please select a course')
      return
    }
    if (!name.trim()) {
      setError('Event name is required')
      return
    }
    if (!price.trim()) {
      setError('Price is required')
      return
    }
    // Parse currency format to number
    const priceNum = parseFloat(parseCurrency(price))
    if (isNaN(priceNum) || priceNum < 0) {
      setError('Please enter a valid price')
      return
    }
    if (!description.trim()) {
      setError('Description is required')
      return
    }
    if (!expirationDate) {
      setError('Expiration date is required')
      return
    }
    if (!expirationTime) {
      setError('Expiration time is required')
      return
    }

    setLoading(true)

    try {
      // Combine expiration date and time into ISO string
      const expirationDateTime = new Date(`${expirationDate}T${expirationTime}`)
      if (isNaN(expirationDateTime.getTime())) {
        setError('Please enter a valid expiration date and time')
        setLoading(false)
        return
      }
      const expirationDateISO = expirationDateTime.toISOString()

      const eventPayload = {
        course_id: courseId,
        name: name.trim(),
        price: priceNum,
        description: description.trim(),
        expiration_date: expirationDateISO,
        updated_at: new Date().toISOString()
      }

      if (isEditMode) {
        // Update existing event
        const { data, error: updateError } = await supabase
          .from('events')
          .update(eventPayload)
          .eq('id', eventData.id)
          .select()
          .single()

        if (updateError) throw updateError

        setSuccess(true)
        // Navigate back to admin page after a short delay
        setTimeout(() => {
          navigate('/admin', { state: { activeView: 'events' } })
        }, 1500)
      } else {
        // Create new event
        const { data, error: insertError } = await supabase
          .from('events')
          .insert(eventPayload)
          .select()
          .single()

        if (insertError) throw insertError

        setSuccess(true)
        // Navigate back to admin page after a short delay
        setTimeout(() => {
          navigate('/admin', { state: { activeView: 'events' } })
        }, 1500)
      }
    } catch (err) {
      console.error('Error saving event:', err)
      setError(`Failed to ${isEditMode ? 'update' : 'create'} event: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    navigate('/admin', { state: { activeView: 'events' } })
  }

  const handleCreateCourse = async () => {
    if (!newCourseName.trim()) {
      setError('Course name is required')
      return
    }

    setCreatingCourse(true)
    setError(null)

    try {
      const { data, error: insertError } = await supabase
        .from('course')
        .insert({
          name: newCourseName.trim(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single()

      if (insertError) throw insertError

      // Reload courses list
      await loadCourses()

      // Select the newly created course
      setCourseId(data.id)

      // Close modal and reset form
      setShowCourseModal(false)
      setNewCourseName('')
    } catch (err) {
      console.error('Error creating course:', err)
      setError(`Failed to create course: ${err.message}`)
    } finally {
      setCreatingCourse(false)
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center">
        <div className="text-gray-900 dark:text-gray-100">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 p-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {isEditMode ? 'Edit Event' : 'Create New Event'}
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              {isEditMode ? 'Update event details below' : 'Fill in the details to create a new event'}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 rounded">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-4 p-3 bg-green-100 dark:bg-green-900 border border-green-400 text-green-700 dark:text-green-300 rounded">
              Event {isEditMode ? 'updated' : 'created'} successfully! Redirecting...
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="course" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Course <span className="text-red-500">*</span>
                </label>
                {!isEditMode && (
                  <button
                    type="button"
                    onClick={() => setShowCourseModal(true)}
                    className="text-sm px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white font-medium rounded-md transition-colors"
                  >
                    + Add New Course
                  </button>
                )}
              </div>
              <CustomSelect
                id="course"
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                disabled={loadingCourses || isEditMode}
                placeholder="Select a course"
                required
                options={courses.map((course) => ({
                  value: course.id,
                  label: course.name
                }))}
              />
              {isEditMode && (
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Course cannot be changed after event creation
                </p>
              )}
            </div>

            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Event Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter event name"
              />
            </div>

            <div>
              <label htmlFor="price" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Price ($) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="price"
                value={price}
                onChange={(e) => {
                  const inputValue = e.target.value
                  // Allow empty input
                  if (!inputValue) {
                    setPrice('')
                    return
                  }
                  // Remove all non-numeric characters except decimal point
                  let numericValue = inputValue.replace(/[^\d.]/g, '')
                  // Prevent multiple decimal points
                  const parts = numericValue.split('.')
                  if (parts.length > 2) {
                    numericValue = parts[0] + '.' + parts.slice(1).join('')
                  }
                  // Limit to 2 decimal places while typing
                  if (parts.length === 2 && parts[1].length > 2) {
                    numericValue = parts[0] + '.' + parts[1].substring(0, 2)
                  }
                  // Always show with dollar sign
                  setPrice(numericValue ? `$${numericValue}` : '')
                }}
                onBlur={(e) => {
                  // Ensure proper formatting on blur (always 2 decimal places)
                  if (e.target.value) {
                    const parsed = parseCurrency(e.target.value)
                    if (parsed) {
                      setPrice(formatCurrency(parsed))
                    } else {
                      setPrice('')
                    }
                  }
                }}
                required
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="$0.00"
              />
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Description <span className="text-red-500">*</span>
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                rows={4}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                placeholder="Enter event description"
              />
            </div>

            <div>
              <label htmlFor="expiration-date" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Expiration Date & Time <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="expiration-date" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                    Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    id="expiration-date"
                    value={expirationDate}
                    onChange={(e) => setExpirationDate(e.target.value)}
                    required
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="expiration-time" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                    Time <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    id="expiration-time"
                    value={expirationTime}
                    onChange={(e) => setExpirationTime(e.target.value)}
                    required
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                When the event registration expires
              </p>
            </div>

            <div className="flex gap-4 pt-4">
              <button
                type="button"
                onClick={handleCancel}
                disabled={loading}
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || loadingCourses}
                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium rounded-md transition-colors disabled:cursor-not-allowed"
              >
                {loading ? 'Saving...' : isEditMode ? 'Update Event' : 'Create Event'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Course Creation Modal */}
      {showCourseModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4"
          onClick={() => {
            if (!creatingCourse) {
              setShowCourseModal(false)
              setNewCourseName('')
              setError(null)
            }
          }}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">
              Add New Course
            </h3>

            {error && (
              <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 rounded">
                {error}
              </div>
            )}

            <div className="mb-4">
              <label htmlFor="new-course-name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Course Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="new-course-name"
                value={newCourseName}
                onChange={(e) => setNewCourseName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !creatingCourse) {
                    e.preventDefault()
                    handleCreateCourse()
                  }
                }}
                disabled={creatingCourse}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                placeholder="Enter course name"
                autoFocus
              />
            </div>

            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => {
                  setShowCourseModal(false)
                  setNewCourseName('')
                  setError(null)
                }}
                disabled={creatingCourse}
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateCourse}
                disabled={creatingCourse || !newCourseName.trim()}
                className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-medium rounded-md transition-colors disabled:cursor-not-allowed"
              >
                {creatingCourse ? 'Creating...' : 'Create Course'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
