import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ThemeProvider } from './contexts/ThemeContext'
import { Login } from './components/Login'
import { SignUp } from './components/SignUp'
import { Dashboard } from './components/Dashboard'
import { Profile } from './components/Profile'
import { EventSignup } from './components/EventSignup'
import { PurchaseHistory } from './components/PurchaseHistory'
import { Layout } from './components/Layout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { ThemeToggle } from './components/ThemeToggle'
import { ForgotPassword } from './components/ForgotPassword'
import { ResetPassword } from './components/ResetPassword'
import { Register } from './components/Register'
import { PaymentConfirmation } from './components/PaymentConfirmation'
import { useState } from 'react'

const AuthApp = () => {
  const { user, profile, loading } = useAuth()
  const [isSignUp, setIsSignUp] = useState(false)

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center">
        <div className="text-gray-900 dark:text-gray-100">Loading...</div>
      </div>
    )
  }

  if (user) {
    // Check if user has completed profile setup
    const hasProfileData = profile?.first_name &&
                          profile?.last_name &&
                          profile?.nick_name &&
                          profile?.email

    // New users without profile data should go to /profile
    if (!hasProfileData) {
      return <Navigate to="/profile" replace />
    }

    // Existing users with profile data go to /dashboard
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">NMYSG</h1>
          <ThemeToggle />
        </div>
        {isSignUp ? (
          <SignUp onToggleMode={() => setIsSignUp(false)} />
        ) : (
          <Login onToggleMode={() => setIsSignUp(true)} />
        )}
      </div>
    </div>
  )
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<AuthApp />} />
            <Route path="/forgot-password" element={
              <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center p-4">
                <div className="w-full max-w-md">
                  <div className="flex justify-between items-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">NMYSG</h1>
                    <ThemeToggle />
                  </div>
                  <ForgotPassword />
                </div>
              </div>
            } />
            <Route path="/reset-password" element={
              <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center p-4">
                <div className="w-full max-w-md">
                  <div className="flex justify-between items-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">NMYSG</h1>
                    <ThemeToggle />
                  </div>
                  <ResetPassword />
                </div>
              </div>
            } />
            <Route
              element={<ProtectedRoute />}
            >
              <Route path="/register" element={<Register />} />
              <Route path="/payment-confirmation" element={<PaymentConfirmation />} />
            </Route>
            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/eventSignup" element={<EventSignup />} />
              <Route path="/purchaseHistory" element={<PurchaseHistory />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App
