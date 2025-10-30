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

  const signIn = async (phone, password) => {
    // Validate phone number format
    const validationError = validatePhoneNumber(phone)
    if (validationError) {
      return { data: null, error: { message: validationError } }
    }

    // Format phone number to E.164 format
    const formattedPhone = formatPhoneNumber(phone)

    const { data, error } = await supabase.auth.signInWithPassword({
      phone: formattedPhone,
      password,
    })

    // Fetch profile after successful sign in
    if (!error && data?.user) {
      await fetchProfile(data.user.id)
    }

    return { data, error }
  }

  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    return { error }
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

    // Upsert profile data to user_profile table
    const { data, error } = await supabase
      .from('user_profile')
      .upsert({
        id: user.id,
        first_name: profileData.firstName,
        last_name: profileData.lastName,
        nick_name: profileData.nickName,
        email: profileData.email,
        phone: formattedPhone,
      })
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
