import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { CustomSelect } from './CustomSelect'

export const EventSignup = () => {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const fileInputRef = useRef(null)
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)

  // Callback ref to set up video when element is mounted
  const setVideoRef = (element) => {
    videoRef.current = element
    if (element && streamRef.current) {
      console.log('Video element mounted, setting stream')
      element.srcObject = streamRef.current
      element.play()
        .then(() => console.log('Video started playing'))
        .catch(err => console.error('Error playing video:', err))
    }
  }

  const [courses, setCourses] = useState([])
  const [events, setEvents] = useState([])
  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [selectedEventId, setSelectedEventId] = useState('')
  const [nickname, setNickname] = useState('')
  const [selfieImageUrl, setSelfieImageUrl] = useState(null)
  const [selfieFile, setSelfieFile] = useState(null)
  const [isCameraOpen, setIsCameraOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [loadingCourses, setLoadingCourses] = useState(true)
  const [loadingEvents, setLoadingEvents] = useState(false)
  const [selfieError, setSelfieError] = useState(false)

  // Load user's nickname from profile
  useEffect(() => {
    if (profile?.nick_name) {
      setNickname(profile.nick_name)
    }
  }, [profile])

  // Check for error message from location state
  useEffect(() => {
    if (location.state?.error) {
      setError(location.state.error)
      // Clear the state to avoid showing error on next visit
      window.history.replaceState({}, document.title)
    }
  }, [location.state])

  // Load courses on mount
  useEffect(() => {
    loadCourses()
  }, [])

  // Load events when course is selected
  useEffect(() => {
    if (selectedCourseId) {
      loadEvents(selectedCourseId)
      setSelectedEventId('') // Reset event selection
    } else {
      setEvents([])
    }
  }, [selectedCourseId])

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

  const loadEvents = async (courseId) => {
    try {
      setLoadingEvents(true)
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('course_id', courseId)
        .order('name')

      if (error) throw error
      setEvents(data || [])
    } catch (err) {
      console.error('Error loading events:', err)
      setError('Failed to load events. Please try again.')
    } finally {
      setLoadingEvents(false)
    }
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const handleSelfieClick = () => {
    // Launch front camera
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({
          video: {
            facingMode: 'user', // Front camera
            width: { ideal: 640 },
            height: { ideal: 480 }
          }
        })
        .then((stream) => {
          console.log('Camera stream obtained:', stream)
          streamRef.current = stream
          setIsCameraOpen(true)
        })
        .catch((err) => {
          console.error('Error accessing camera:', err)
          setError('Unable to access camera. Please check permissions.')
          // Fallback to file input
          fileInputRef.current?.click()
        })
    } else {
      // Fallback to file input if camera API not available
      fileInputRef.current?.click()
    }
  }

  // Set up video stream when modal opens and video element is ready
  useEffect(() => {
    if (isCameraOpen && streamRef.current) {
      // Use requestAnimationFrame to ensure DOM is updated
      const setupVideo = () => {
        if (videoRef.current && streamRef.current) {
          console.log('Setting up video element with stream')
          const video = videoRef.current
          const stream = streamRef.current

          video.srcObject = stream

          // Ensure video plays
          video.play()
            .then(() => {
              console.log('Video is playing')
            })
            .catch(err => {
              console.error('Error playing video:', err)
              // Error is logged but not shown to user as camera stream works fine
            })
        } else {
          console.log('Video element or stream not ready:', {
            videoReady: !!videoRef.current,
            streamReady: !!streamRef.current
          })
        }
      }

      // Try immediately first
      requestAnimationFrame(() => {
        setupVideo()
        // If that didn't work, try again after a short delay
        setTimeout(setupVideo, 100)
      })
    }
  }, [isCameraOpen])

  // Handle video loaded metadata
  const handleVideoLoadedMetadata = () => {
    console.log('Video metadata loaded')
    if (videoRef.current && streamRef.current) {
      // Ensure video is playing
      videoRef.current.play().catch(err => {
        console.error('Error playing video after metadata loaded:', err)
      })
    }
  }

  // Handle video can play event
  const handleVideoCanPlay = () => {
    console.log('Video can play')
  }

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current
      const canvas = canvasRef.current
      const context = canvas.getContext('2d')

      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      context.drawImage(video, 0, 0)

      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], `selfie-${Date.now()}.jpg`, { type: 'image/jpeg' })
          setSelfieFile(file)
          setSelfieImageUrl(URL.createObjectURL(blob))
          setSelfieError(false)
          setError(null)
        }
      }, 'image/jpeg', 0.9)

      // Stop camera stream explicitly
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => {
          track.stop()
          track.enabled = false
        })
        streamRef.current = null
      }

      if (videoRef.current) {
        videoRef.current.srcObject = null
      }

      setIsCameraOpen(false)
    }
  }

  const cancelCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        track.stop()
        track.enabled = false
      })
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setIsCameraOpen(false)
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelfieFile(file)
      setSelfieImageUrl(URL.createObjectURL(file))
      setSelfieError(false)
      setError(null)
    }
  }

  const uploadSelfie = async () => {
    if (!selfieFile || !user) return null

    try {
      // Validate file type
      if (!selfieFile.type.startsWith('image/')) {
        throw new Error('File must be an image')
      }

      // Validate file size (max 5MB)
      const maxSize = 5 * 1024 * 1024 // 5MB
      if (selfieFile.size > maxSize) {
        throw new Error('Image size must be less than 5MB')
      }

      const fileExt = selfieFile.name.split('.').pop() || 'jpg'
      const fileName = `${user.id}/${Date.now()}.${fileExt}`
      const filePath = `${fileName}`

      // Upload to Supabase storage
      const { data, error } = await supabase.storage
        .from('selfies')
        .upload(filePath, selfieFile, {
          cacheControl: '3600',
          upsert: false,
          contentType: selfieFile.type || 'image/jpeg'
        })

      if (error) {
        console.error('Supabase upload error:', error)
        throw new Error(`Failed to upload image: ${error.message}`)
      }

      if (!data?.path) {
        throw new Error('Upload succeeded but no file path returned')
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('selfies')
        .getPublicUrl(data.path)

      if (!urlData?.publicUrl) {
        throw new Error('Failed to generate public URL for uploaded image')
      }

      return urlData.publicUrl
    } catch (err) {
      console.error('Error uploading selfie:', err)
      throw err instanceof Error ? err : new Error('Failed to upload selfie image')
    }
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    // Validation
    if (!selectedCourseId) {
      setError('Please select a course')
      setLoading(false)
      return
    }

    if (!selectedEventId) {
      setError('Please select an event')
      setLoading(false)
      return
    }

    if (!nickname.trim()) {
      setError('Please enter your nickname')
      setLoading(false)
      return
    }

    if (!selfieFile) {
      setError('Please add a selfie photo before submitting')
      setSelfieError(true)
      setLoading(false)
      return
    }
    setSelfieError(false)

    const selectedEvent = events.find(e => e.id === selectedEventId)
    if (!selectedEvent) {
      setError('Selected event not found')
      setLoading(false)
      return
    }

    try {
      // Upload selfie (required)
      const imageUrl = await uploadSelfie()
      if (!imageUrl) {
        throw new Error('Failed to upload selfie photo')
      }

      const isFreeEvent = selectedEvent.price === 0
      const paymentStatus = isFreeEvent ? 'paid' : 'pending'
      // Generate a pseudo-intent ID for free events so we have something to track
      const paymentIntentId = isFreeEvent ? `free_${Date.now()}_${Math.random().toString(36).substr(2, 9)}` : null

      // Always create a new registration (allow multiple purchases)
      const { data: registrationResult, error: insertError } = await supabase
        .from('event_registrations')
        .insert({
          user_id: user.id,
          event_id: selectedEventId,
          course_id: selectedCourseId,
          nickname: nickname.trim(),
          selfie_image_url: imageUrl,
          payment_status: paymentStatus,
          payment_intent_id: paymentIntentId
        })
        .select()
        .single()

      if (insertError) throw insertError

      // If free event, record payment history and go straight to confirmation
      if (isFreeEvent) {
        // Insert payment history record for free event
        const { error: historyError } = await supabase
          .from('payment_history')
          .insert({
            user_id: user.id,
            course_id: selectedCourseId,
            event_id: selectedEventId,
            payment_intent_id: paymentIntentId,
            amount_paid: 0,
            payment_date: new Date().toISOString()
          })

        if (historyError) {
          console.error('Error creating payment history for free event:', historyError)
          // Non-critical error, continue to confirmation
        }

        // Send notification email to info@
        try {
          await fetch('/api/notify-signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              eventName: selectedEvent.name,
              courseName: courses.find(c => c.id === selectedCourseId)?.name || '',
              userName: `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() || nickname,
              userEmail: user.email,
              userPhone: profile?.phone || '',
              amount: 0,
              registrationId: registrationResult.id,
              paymentStatus: 'Free'
            })
          })
        } catch (notifyError) {
          console.error('Failed to send signup notification:', notifyError)
          // Continue flow even if notification fails
        }

        navigate('/payment-confirmation', {
          state: {
            registrationData: {
              type: 'event',
              registrationId: registrationResult.id,
              courseId: selectedCourseId,
              eventId: selectedEventId,
              courseName: courses.find(c => c.id === selectedCourseId)?.name || '',
              eventName: selectedEvent.name,
              eventPrice: 0,
              nickname: nickname.trim(),
              selfieImageUrl: imageUrl,
              friendlyId: registrationResult.friendly_id
            }
          }
        })
        return
      }

      // Navigate to payments page with registration data
      navigate('/payments', {
        state: {
          type: 'event',
          registrationId: registrationResult.id,
          courseId: selectedCourseId,
          eventId: selectedEventId,
          courseName: courses.find(c => c.id === selectedCourseId)?.name || '',
          eventName: selectedEvent.name,
          eventPrice: selectedEvent.price,
          nickname: nickname.trim(),
          selfieImageUrl: imageUrl,
          friendlyId: registrationResult.friendly_id
        }
      })
    } catch (err) {
      console.error('Registration error:', err)
      setError(err.message || 'Failed to register for event. Please try again.')
      setLoading(false)
    }
  }

  // Cleanup camera stream on unmount or when modal closes
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
        streamRef.current = null
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null
      }
    }
  }, [])

  return (
    <div>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100">
          Event Signup
        </h2>

        <form onSubmit={handleRegister} className="space-y-4">
          <div className="flex flex-col md:flex-row gap-6">
            {/* Selfie Upload Area */}
            <div className="flex-shrink-0">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Selfie <span className="text-red-500">*</span>
              </label>
              <div
                onClick={handleSelfieClick}
                className={`w-32 h-32 rounded-full bg-gray-200 dark:bg-gray-700 border-2 cursor-pointer transition-colors flex items-center justify-center overflow-hidden ${selfieError
                  ? 'border-red-500 dark:border-red-500'
                  : 'border-gray-300 dark:border-gray-600 hover:border-blue-500 dark:hover:border-blue-600'
                  }`}
              >
                {selfieImageUrl ? (
                  <img
                    src={selfieImageUrl}
                    alt="Selfie preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center p-2">
                    <svg className="w-8 h-8 mx-auto text-gray-400 dark:text-gray-500 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <p className="text-xs text-gray-600 dark:text-gray-400">Click to add</p>
                  </div>
                )}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                <div>Click here to add your selfie,</div>
                <div>used by the NMYSG cameras</div>
                <div className="text-red-500 font-medium mt-1">Required</div>
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="user"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {/* Form Fields */}
            <div className="flex-1 space-y-4">
              <div>
                <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  First Name
                </label>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {profile?.first_name || 'Not set'}
                </p>
              </div>

              <div>
                <label htmlFor="courseName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Course Name
                </label>
                <CustomSelect
                  id="courseName"
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  disabled={loadingCourses}
                  placeholder="Select a course"
                  required
                  options={courses.map((course) => ({
                    value: course.id,
                    label: course.name
                  }))}
                />
              </div>

              <div>
                <label htmlFor="eventName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Event Name
                </label>
                <CustomSelect
                  id="eventName"
                  value={selectedEventId}
                  onChange={(e) => setSelectedEventId(e.target.value)}
                  disabled={!selectedCourseId || loadingEvents}
                  placeholder="Select an event"
                  required
                  options={events.map((event) => ({
                    value: event.id,
                    label: `${event.name} - ${formatCurrency(event.price)}`
                  }))}
                />
              </div>

              <div>
                <label htmlFor="nickname" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nickname
                </label>
                <input
                  id="nickname"
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 rounded">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full md:w-auto px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Processing...' : 'Register & Pay'}
          </button>
        </form>
      </div>

      {/* Camera Modal */}
      {isCameraOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-auto">
            <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100">
              Take Your Selfie
            </h3>
            <div className="relative mb-4">
              <video
                ref={setVideoRef}
                autoPlay
                playsInline
                muted
                onLoadedMetadata={handleVideoLoadedMetadata}
                onCanPlay={handleVideoCanPlay}
                className="w-full rounded-lg bg-gray-900"
                style={{ transform: 'scaleX(-1)', minHeight: '300px' }} // Mirror effect
              />
              <canvas ref={canvasRef} className="hidden" />
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={capturePhoto}
                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
              >
                Capture
              </button>
              <button
                type="button"
                onClick={cancelCamera}
                className="flex-1 px-4 py-2 bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-700 text-gray-900 dark:text-gray-100 font-medium rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
