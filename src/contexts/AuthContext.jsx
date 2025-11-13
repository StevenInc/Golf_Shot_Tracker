import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { formatPhoneNumber, validatePhoneNumber } from '../lib/phoneUtils'

const AuthContext = createContext({})

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  // Fetch user profile from user_profile table
  const fetchProfile = async (userId) => {
    if (!userId) {
      setProfile(null)
      return
    }

    const { data, error } = await supabase
      .from('user_profile')
      .select('*')
      .eq('id', userId)
      .single()

    if (error && error.code !== 'PGRST116') {
      // PGRST116 means no rows returned, which is ok for new users
      console.error('Error fetching profile:', error)
    } else {
      setProfile(data)
    }
  }

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) {
        fetchProfile(session.user.id)
      }
      setLoading(false)
    })

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) {
        fetchProfile(session.user.id)
      } else {
        setProfile(null)
      }
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  const signUpWithPhone = async (phone, password) => {
    // Validate phone number format
    const validationError = validatePhoneNumber(phone)
    if (validationError) {
      return { data: null, error: { message: validationError } }
    }

    // Format phone number to E.164 format
    const formattedPhone = formatPhoneNumber(phone)

    const { data, error } = await supabase.auth.signUp({
      phone: formattedPhone,
      password,
    })
    return { data, error }
  }

  const verifyOTP = async (phone, token) => {
    // Format phone number to E.164 format
    const formattedPhone = formatPhoneNumber(phone)

    const { data, error } = await supabase.auth.verifyOtp({
      phone: formattedPhone,
      token,
      type: 'sms',
    })

    // Fetch profile after successful OTP verification
    if (!error && data?.user) {
      await fetchProfile(data.user.id)
    }

    return { data, error }
  }

  const signIn = async (identifier, password, loginType = 'phone') => {
    let authParams = {}

    if (loginType === 'phone') {
      // Validate phone number format
      const validationError = validatePhoneNumber(identifier)
      if (validationError) {
        return { data: null, error: { message: validationError } }
      }

      // Format phone number to E.164 format
      const formattedPhone = formatPhoneNumber(identifier)
      authParams = { phone: formattedPhone, password }
    } else {
      // Email login
      authParams = { email: identifier, password }
    }

    const { data, error } = await supabase.auth.signInWithPassword(authParams)

    // Fetch profile after successful sign in
    if (!error && data?.user) {
      await fetchProfile(data.user.id)
    }

    return { data, error }
  }

  const signOut = async () => {
    try {
      // Try to sign out from Supabase
      const { error } = await supabase.auth.signOut()

      // Even if there's an error (e.g., session already invalid),
      // clear local state to ensure user is logged out on client side
      if (error) {
        console.warn('Sign out error (clearing local state anyway):', error)
      }
    } catch (err) {
      // If signOut throws an error, log it but continue with local cleanup
      console.warn('Sign out exception (clearing local state anyway):', err)
    } finally {
      // Always clear local state regardless of server response
      setUser(null)
      setSession(null)
      setProfile(null)

      // Clear any stored session data from localStorage
      // Supabase stores session data with keys starting with 'sb-' followed by project ref
      try {
        const keys = Object.keys(localStorage)
        keys.forEach(key => {
          if (key.startsWith('sb-') || key.includes('supabase.auth.token')) {
            localStorage.removeItem(key)
          }
        })
        // Also clear sessionStorage
        const sessionKeys = Object.keys(sessionStorage)
        sessionKeys.forEach(key => {
          if (key.startsWith('sb-') || key.includes('supabase.auth.token')) {
            sessionStorage.removeItem(key)
          }
        })
      } catch (e) {
        console.warn('Error clearing storage:', e)
      }
    }

    return { error: null }
  }

  const resendOTP = async (phone) => {
    // Format phone number to E.164 format
    const formattedPhone = formatPhoneNumber(phone)

    const { data, error } = await supabase.auth.resend({
      type: 'sms',
      phone: formattedPhone,
    })
    return { data, error }
  }

  const updateProfile = async (profileData) => {
    if (!user?.id) {
      return { data: null, error: { message: 'User not authenticated' } }
    }

    // Format phone number if provided
    const formattedPhone = profileData.phone
      ? formatPhoneNumber(profileData.phone)
      : user.phone

    // Check if email has changed or needs to be set
    const currentEmail = user.email?.trim() || ''
    const newEmail = profileData.email?.trim() || ''
    // Update if: email is provided AND (it's different OR user doesn't have an email yet)
    const emailChanged = newEmail && (newEmail !== currentEmail || !currentEmail)

    console.log('Email update check:', {
      currentEmail: currentEmail || '(none)',
      newEmail,
      emailChanged,
      userId: user.id,
      hasCurrentEmail: !!currentEmail,
    })

    // If email changed or needs to be set, update it in auth.users table using admin API
    if (emailChanged) {
      // Get the current session token
      const { data: { session: currentSession } } = await supabase.auth.getSession()

      if (!currentSession?.access_token) {
        console.error('No access token available')
        return { data: null, error: { message: 'Unable to get authentication token' } }
      }

      try {
        console.log('Calling API to update email...')
        // Call the API endpoint to update email in auth.users table
        const response = await fetch('/api/update-user-email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${currentSession.access_token}`,
          },
          body: JSON.stringify({
            userId: user.id,
            email: newEmail,
            emailConfirm: true, // Set to false if you want email confirmation
          }),
        })

        console.log('API Response status:', response.status)

        const result = await response.json()
        console.log('API Response:', result)

        if (!response.ok) {
          console.error('API Error:', result.error)
          return { data: null, error: { message: result.error || 'Failed to update email' } }
        }

        console.log('Email updated successfully in auth.users')

        // Refresh the session to get updated user data
        const { data: { session: updatedSession }, error: sessionError } = await supabase.auth.getSession()
        if (sessionError) {
          console.error('Error refreshing session:', sessionError)
        }
        if (updatedSession?.user) {
          console.log('Updated user email:', updatedSession.user.email)
          setUser(updatedSession.user)
          setSession(updatedSession)
        }
      } catch (fetchError) {
        console.error('Error calling update-user-email API:', fetchError)
        return { data: null, error: { message: `Failed to update email: ${fetchError.message}` } }
      }
    } else {
      console.log('Email not changed, skipping auth.users update')
    }

    // Upsert profile data to user_profile table
    const profileUpdate = {
      id: user.id,
      first_name: profileData.firstName,
      last_name: profileData.lastName,
      nick_name: profileData.nickName,
      email: profileData.email,
      phone: formattedPhone,
    }

    // Add selfie_image_url if provided
    if (profileData.selfieImageUrl !== undefined) {
      profileUpdate.selfie_image_url = profileData.selfieImageUrl
    }

    const { data, error } = await supabase
      .from('user_profile')
      .upsert(profileUpdate)
      .select()
      .single()

    if (!error && data) {
      setProfile(data)
    }

    return { data, error }
  }

  const value = {
    user,
    session,
    profile,
    loading,
    signUpWithPhone,
    verifyOTP,
    signIn,
    signOut,
    resendOTP,
    updateProfile,
    fetchProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
