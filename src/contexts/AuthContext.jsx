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
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      setLoading(false)
    })

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setUser(session?.user ?? null)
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
    // Update user metadata with profile information
    const { data, error } = await supabase.auth.updateUser({
      data: {
        first_name: profileData.firstName,
        last_name: profileData.lastName,
        nick_name: profileData.nickName,
        email: profileData.email,
      },
    })
    return { data, error }
  }

  const value = {
    user,
    session,
    loading,
    signUpWithPhone,
    verifyOTP,
    signIn,
    signOut,
    resendOTP,
    updateProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
