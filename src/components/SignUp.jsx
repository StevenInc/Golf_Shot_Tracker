import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { formatPhoneNumber, validatePhoneNumber } from '../lib/phoneUtils'

export const SignUp = ({ onToggleMode }) => {
  const navigate = useNavigate()
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState('phone') // 'phone' or 'otp'
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [smsConsent, setSmsConsent] = useState(false)
  const { signUpWithPhone, verifyOTP, resendOTP } = useAuth()

  const handlePhoneSubmit = async (e) => {
    e.preventDefault()
    setError(null)

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }

    // Validate phone number format before submitting
    const phoneValidationError = validatePhoneNumber(phone)
    if (phoneValidationError) {
      setError(phoneValidationError)
      return
    }

    if (!smsConsent) {
      setError('You must agree to receive text messages to continue')
      return
    }

    setLoading(true)

    const { error } = await signUpWithPhone(phone, password)
    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      // Successfully sent OTP, move to verification step
      setStep('otp')
      setLoading(false)
    }
  }

  const handleOTPSubmit = async (e) => {
    e.preventDefault()
    setError(null)

    if (!otp || otp.length !== 6) {
      setError('Please enter a valid 6-digit code')
      return
    }

    setLoading(true)

    const { data, error } = await verifyOTP(phone, otp)
    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      // OTP verified, redirect to profile page immediately
      navigate('/profile', { replace: true })
    }
  }

  const handleResendOTP = async () => {
    setError(null)
    setLoading(true)
    const { error } = await resendOTP(phone)
    if (error) {
      setError(error.message)
    } else {
      setError(null)
    }
    setLoading(false)
  }

  if (step === 'otp') {
    return (
      <div className="w-full max-w-md mx-auto">
        <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-gray-100">Verify Phone Number</h2>
        <div className="mb-4 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <p className="text-sm text-gray-700 dark:text-gray-300">
            We've sent a verification code to <strong>{phone}</strong>
          </p>
        </div>
        <form onSubmit={handleOTPSubmit} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 rounded">
              {error}
            </div>
          )}
          <div>
            <label htmlFor="otp" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Verification Code
            </label>
            <input
              id="otp"
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              required
              placeholder="000000"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-center text-2xl tracking-widest focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Verifying...' : 'Verify Code'}
          </button>
          <button
            type="button"
            onClick={handleResendOTP}
            disabled={loading}
            className="w-full py-2 px-4 text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Resend Code
          </button>
          <button
            type="button"
            onClick={() => setStep('phone')}
            className="w-full py-2 px-4 text-gray-600 dark:text-gray-400 hover:underline text-sm"
          >
            Change phone number
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-gray-100">Sign Up</h2>
      <form onSubmit={handlePhoneSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 rounded">
            {error}
          </div>
        )}
        <div>
          <label htmlFor="signup-phone" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Phone Number
          </label>
          <input
            id="signup-phone"
            type="tel"
            value={phone}
            onChange={(e) => {
              const input = e.target.value
              // Allow user to type freely, but auto-format on blur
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
            Include country code (e.g., +1 for US/Canada, +44 for UK)
          </p>
          <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
            Example: +12345678901 (US) or +441234567890 (UK)
          </p>
        </div>
        <div>
          <label htmlFor="signup-password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Password
          </label>
          <input
            id="signup-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label htmlFor="confirm-password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Confirm Password
          </label>
          <input
            id="confirm-password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={6}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={smsConsent}
              onChange={(e) => setSmsConsent(e.target.checked)}
              required
              className="mt-1 w-4 h-4 text-blue-600 border-gray-300 dark:border-gray-600 rounded focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-800"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">

              <div>I agree to receive text messages from</div>
              <div><strong>Never Miss Your Shot Golf</strong>.</div>
              <div>You will recieve a one time PIN number to register.</div>
              <div>and a notification when your video is ready to view.</div>
              <a
                href="https://www.nevermissyourshotgolf.com/smsconsent"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 dark:text-blue-400 hover:underline"
              >
                View terms
              </a>
            </span>
          </label>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Sending code...' : 'Send Verification Code'}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-gray-600 dark:text-gray-400">
        Already have an account?{' '}
        <button
          onClick={onToggleMode}
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          Sign in
        </button>
      </p>
    </div>
  )
}
