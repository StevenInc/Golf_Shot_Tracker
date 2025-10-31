import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { formatPhoneNumber, validatePhoneNumber } from '../lib/phoneUtils'

export const Login = ({ onToggleMode }) => {
  const [loginType, setLoginType] = useState('phone') // 'phone' or 'email'
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const { signIn } = useAuth()
  const navigate = useNavigate()

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!email || !email.trim()) {
      return 'Email is required'
    }
    if (!emailRegex.test(email.trim())) {
      return 'Please enter a valid email address'
    }
    return null
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)

    if (loginType === 'phone') {
      // Format phone number first (automatically adds +1 if no country code)
      const formattedPhone = formatPhoneNumber(phone)
      setPhone(formattedPhone)

      // Validate phone number format before submitting
      const phoneValidationError = validatePhoneNumber(formattedPhone)
      if (phoneValidationError) {
        setError(phoneValidationError)
        return
      }

      setLoading(true)
      const { error } = await signIn(formattedPhone, password, 'phone')
      if (error) {
        setError(error.message)
        setLoading(false)
      } else {
        // Successful sign in, redirect to dashboard
        navigate('/dashboard', { replace: true })
      }
    } else {
      // Email validation
      const emailValidationError = validateEmail(email)
      if (emailValidationError) {
        setError(emailValidationError)
        return
      }

      setLoading(true)
      const { error } = await signIn(email.trim(), password, 'email')
      if (error) {
        setError(error.message)
        setLoading(false)
      } else {
        // Successful sign in, redirect to dashboard
        navigate('/dashboard', { replace: true })
      }
    }
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-gray-100">Sign In</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 rounded">
            {error}
          </div>
        )}

        {/* Login Type Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Sign in with:
          </label>
          <div className="flex gap-4">
            <label className="flex items-center">
              <input
                type="radio"
                name="loginType"
                value="phone"
                checked={loginType === 'phone'}
                onChange={(e) => {
                  setLoginType(e.target.value)
                  setError(null)
                  setEmail('')
                }}
                className="mr-2"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Phone</span>
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                name="loginType"
                value="email"
                checked={loginType === 'email'}
                onChange={(e) => {
                  setLoginType(e.target.value)
                  setError(null)
                  setPhone('')
                }}
                className="mr-2"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Email</span>
            </label>
          </div>
        </div>

        {/* Phone Input */}
        {loginType === 'phone' && (
          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Phone Number
            </label>
            <input
              id="phone"
              type="tel"
              value={phone}
              onChange={(e) => {
                const input = e.target.value
                setPhone(input)
              }}
              onBlur={(e) => {
                // Format phone number when user leaves the field
                const formatted = formatPhoneNumber(e.target.value)
                setPhone(formatted)
              }}
              required
              placeholder="+12345678901"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Country code optional (defaults to +1 for US/Canada). Include for other countries (e.g., +44 for UK)
            </p>
          </div>
        )}

        {/* Email Input */}
        {loginType === 'email' && (
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="example@email.com"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Password
            </label>
            <button
              type="button"
              onClick={() => navigate('/forgot-password')}
              className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
            >
              Forgot password?
            </button>
          </div>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-gray-600 dark:text-gray-400">
        Don't have an account?{' '}
        <button
          onClick={onToggleMode}
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          Sign up
        </button>
      </p>
    </div>
  )
}
