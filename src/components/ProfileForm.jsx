import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { formatPhoneForDisplay, cleanPhoneNumber, formatPhoneNumber } from '../lib/phoneUtils'

export const ProfileForm = ({ userId: targetUserId }) => {
  const { user, profile, updateProfile } = useAuth()
  const navigate = useNavigate()
  const fileInputRef = useRef(null)
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [nickName, setNickName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [profileImageUrl, setProfileImageUrl] = useState(null)
  const [profileImageFile, setProfileImageFile] = useState(null)
  const [isCameraOpen, setIsCameraOpen] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)
  const [targetProfile, setTargetProfile] = useState(null)
  const [loadingProfile, setLoadingProfile] = useState(false)

  const isEditingOtherUser = targetUserId && targetUserId !== user?.id
  const effectiveUserId = targetUserId || user?.id

  // Check if user has permission to edit
  useEffect(() => {
    if (isEditingOtherUser && !profile?.isadmin) {
      setError('You do not have permission to edit this profile')
      navigate('/dashboard')
    }
  }, [isEditingOtherUser, profile?.isadmin, navigate])

  // Load target user's profile if editing another user
  useEffect(() => {
    if (isEditingOtherUser && targetUserId) {
      setLoadingProfile(true)
      const loadTargetProfile = async () => {
        const { data, error: fetchError } = await supabase
          .from('user_profile')
          .select('*')
          .eq('id', targetUserId)
          .single()

        if (fetchError) {
          setError(`Failed to load profile: ${fetchError.message}`)
          setLoadingProfile(false)
          return
        }

        if (data) {
          setTargetProfile(data)
          setFirstName(data.first_name || '')
          setLastName(data.last_name || '')
          setNickName(data.nick_name || '')
          setEmail(data.email || '')
          setPhone(data.phone || '')
          setProfileImageUrl(data.selfie_image_url || null)
        }
        setLoadingProfile(false)
      }
      loadTargetProfile()
    }
  }, [targetUserId, isEditingOtherUser])

  // Load existing profile data when component mounts or profile changes (for own profile)
  useEffect(() => {
    if (!isEditingOtherUser && profile) {
      setFirstName(profile.first_name || '')
      setLastName(profile.last_name || '')
      setNickName(profile.nick_name || '')
      setEmail(profile.email || '')
      setPhone(profile.phone || '')
      setProfileImageUrl(profile.selfie_image_url || null)
    }
  }, [profile, isEditingOtherUser])

  // Set up video stream when modal opens
  useEffect(() => {
    if (isCameraOpen && streamRef.current) {
      const setupVideo = () => {
        if (videoRef.current && streamRef.current) {
          const video = videoRef.current
          video.srcObject = streamRef.current
          video.play().catch(err => {
            console.error('Error playing video:', err)
            // Error is logged but not shown to user as camera stream works fine
          })
        }
      }
      requestAnimationFrame(() => {
        setupVideo()
        setTimeout(setupVideo, 100)
      })
    }
  }, [isCameraOpen])

  // Cleanup camera stream on unmount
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

  const handleProfileSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setSuccess(false)

    // Validate required fields
    if (!firstName.trim()) {
      setError('First name is required')
      return
    }
    if (!lastName.trim()) {
      setError('Last name is required')
      return
    }
    if (!nickName.trim()) {
      setError('Nick name is required')
      return
    }
    if (!email.trim()) {
      setError('Email is required')
      return
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address')
      return
    }

    setLoading(true)

    try {
      // Upload profile photo if a new one was selected
      let imageUrl = isEditingOtherUser
        ? (targetProfile?.selfie_image_url || null)
        : (profile?.selfie_image_url || null)

      if (profileImageFile) {
        imageUrl = await uploadProfilePhoto()
        if (!imageUrl) {
          setError('Failed to upload profile photo')
          setLoading(false)
          return
        }
      }

      if (isEditingOtherUser) {
        // Update another user's profile (admin only)
        const formattedPhone = phone ? formatPhoneNumber(phone) : targetProfile?.phone || ''

        const profileUpdate = {
          id: targetUserId,
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          nick_name: nickName.trim(),
          email: email.trim(),
          phone: formattedPhone,
        }

        if (imageUrl !== undefined) {
          profileUpdate.selfie_image_url = imageUrl
        }

        const { error: updateError } = await supabase
          .from('user_profile')
          .update(profileUpdate)
          .eq('id', targetUserId)
          .select()
          .single()

        if (updateError) {
          setError(updateError.message)
          setLoading(false)
        } else {
          setSuccess(true)
          setLoading(false)
          // Navigate back to admin page after successful profile update
          setTimeout(() => {
            navigate('/admin', { state: { activeView: 'users' } })
          }, 1000)
        }
      } else {
        // Update own profile
        const { error: updateError } = await updateProfile({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          nickName: nickName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          selfieImageUrl: imageUrl,
        })

        if (updateError) {
          setError(updateError.message)
          setLoading(false)
        } else {
          setSuccess(true)
          setLoading(false)
          // Navigate to dashboard after successful profile completion
          setTimeout(() => {
            navigate('/dashboard')
          }, 1000)
        }
      }
    } catch (err) {
      console.error('Error updating profile:', err)
      setError(err.message || 'Failed to update profile')
      setLoading(false)
    }
  }

  const handlePhotoClick = () => {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 640 },
            height: { ideal: 480 }
          }
        })
        .then((stream) => {
          streamRef.current = stream
          setIsCameraOpen(true)
        })
        .catch((err) => {
          console.error('Error accessing camera:', err)
          setError('Unable to access camera. Please check permissions.')
          fileInputRef.current?.click()
        })
    } else {
      fileInputRef.current?.click()
    }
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
          const file = new File([blob], `profile-${Date.now()}.jpg`, { type: 'image/jpeg' })
          setProfileImageFile(file)
          setProfileImageUrl(URL.createObjectURL(blob))
        }
      }, 'image/jpeg', 0.9)

      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
        streamRef.current = null
      }
      setIsCameraOpen(false)
    }
  }

  const cancelCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    setIsCameraOpen(false)
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      setProfileImageFile(file)
      setProfileImageUrl(URL.createObjectURL(file))
    }
  }

  const uploadProfilePhoto = async () => {
    if (!profileImageFile || !effectiveUserId) return null

    try {
      if (!profileImageFile.type.startsWith('image/')) {
        throw new Error('File must be an image')
      }

      const maxSize = 5 * 1024 * 1024 // 5MB
      if (profileImageFile.size > maxSize) {
        throw new Error('Image size must be less than 5MB')
      }

      const fileExt = profileImageFile.name.split('.').pop() || 'jpg'
      const fileName = `${effectiveUserId}/profile-${Date.now()}.${fileExt}`
      const filePath = `${fileName}`

      const { data, error } = await supabase.storage
        .from('selfies')
        .upload(filePath, profileImageFile, {
          cacheControl: '3600',
          upsert: false,
          contentType: profileImageFile.type || 'image/jpeg'
        })

      if (error) {
        console.error('Supabase upload error:', error)
        throw new Error(`Failed to upload image: ${error.message}`)
      }

      if (!data?.path) {
        throw new Error('Upload succeeded but no file path returned')
      }

      const { data: urlData } = supabase.storage
        .from('selfies')
        .getPublicUrl(data.path)

      if (!urlData?.publicUrl) {
        throw new Error('Failed to generate public URL for uploaded image')
      }

      return urlData.publicUrl
    } catch (err) {
      console.error('Error uploading profile photo:', err)
      throw err instanceof Error ? err : new Error('Failed to upload profile photo')
    }
  }

  if (loadingProfile) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="text-gray-900 dark:text-gray-100">Loading profile...</div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100">
        {isEditingOtherUser ? 'Edit User Profile' : 'Profile Information'}
      </h2>

      {success && (
        <div className="mb-4 p-3 bg-green-100 dark:bg-green-900 border border-green-400 text-green-700 dark:text-green-300 rounded">
          Profile updated successfully!
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 rounded">
          {error}
        </div>
      )}

      <form onSubmit={handleProfileSubmit} className="space-y-4">
        {/* Profile Photo Upload */}
        <div className="flex flex-col md:flex-row gap-6 items-start">
          <div className="flex-shrink-0">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Profile Photo
            </label>
            <div
              onClick={handlePhotoClick}
              className="w-32 h-32 rounded-full bg-gray-200 dark:bg-gray-700 border-2 border-gray-300 dark:border-gray-600 cursor-pointer hover:border-blue-500 dark:hover:border-blue-600 transition-colors flex items-center justify-center overflow-hidden"
            >
              {profileImageUrl ? (
                <img
                  src={profileImageUrl}
                  alt="Profile preview"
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
              Click to add or change your profile photo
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

          <div className="flex-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  First Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="firstName"
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                  placeholder="John"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Last Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="lastName"
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                  placeholder="Doe"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="nickName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Nick Name <span className="text-red-500">*</span>
          </label>
          <input
            id="nickName"
            type="text"
            value={nickName}
            onChange={(e) => setNickName(e.target.value)}
            required
            placeholder="Johnny"
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Email Address <span className="text-red-500">*</span>
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="john.doe@example.com"
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Phone Number
          </label>
          <input
            id="phone"
            type="tel"
            value={formatPhoneForDisplay(phone)}
            onChange={(e) => {
              // Store only digits, but display formatted
              const cleaned = cleanPhoneNumber(e.target.value)
              setPhone(cleaned)
            }}
            placeholder="(555) 123-4567"
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full md:w-auto px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Saving...' : 'Save Profile'}
        </button>
      </form>

      {/* Camera Modal */}
      {isCameraOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-auto">
            <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100">
              Take Your Photo
            </h3>
            <div className="relative mb-4">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full rounded-lg bg-gray-900"
                style={{ transform: 'scaleX(-1)', minHeight: '300px' }}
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
