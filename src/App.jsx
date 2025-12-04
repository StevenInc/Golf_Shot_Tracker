import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ThemeProvider } from './contexts/ThemeContext'
import { Login } from './components/Login'
import { SignUp } from './components/SignUp'
import { Home } from './components/Home'
import { Help } from './components/Help'
import { SubmitTicket } from './components/SubmitTicket'
import { TicketConfirmation } from './components/TicketConfirmation'
import { Dashboard } from './components/Dashboard'
import { Profile } from './components/Profile'
import { EventSignup } from './components/EventSignup'
import { PurchaseHistory } from './components/PurchaseHistory'
import { MyContent } from './components/MyContent'
import { RefundForm } from './components/RefundForm'
import { Ambassador } from './components/Ambassador'
import { Admin } from './components/Admin'
import { EventForm } from './components/EventForm'
import { EditorDashboard } from './components/EditorDashboard'
import { Layout } from './components/Layout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { ThemeToggle } from './components/ThemeToggle'
import { ForgotPassword } from './components/ForgotPassword'
import { ResetPassword } from './components/ResetPassword'
import { Register } from './components/Register'
import { PaymentConfirmation } from './components/PaymentConfirmation'
import { Payments } from './components/Payments'
import { useNavigate } from 'react-router-dom'
import logo from './assets/images/NMYSG_logo.png'

const LoginPage = () => {
  const navigate = useNavigate()
  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex justify-between items-center mb-8">
          <img
            src={logo}
            alt="NMYSG Logo"
            className="h-10 md:h-12 object-contain"
          />
          <ThemeToggle />
        </div>
        <Login onToggleMode={() => navigate('/signup')} />
      </div>
    </div>
  )
}

const SignUpPage = () => {
  const navigate = useNavigate()
  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex justify-between items-center mb-8">
          <img
            src={logo}
            alt="NMYSG Logo"
            className="h-10 md:h-12 object-contain"
          />
          <ThemeToggle />
        </div>
        <SignUp onToggleMode={() => navigate('/login')} />
      </div>
    </div>
  )
}

const HomeRedirect = () => {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center">
        <div className="text-gray-900 dark:text-gray-100">Loading...</div>
      </div>
    )
  }

  if (user) {
    // Always redirect authenticated users to /dashboard
    return <Navigate to="/dashboard" replace />
  }

  return <Home />
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/home" element={<Home />} />
            <Route path="/help" element={<Help />} />
            <Route path="/submit-ticket" element={<SubmitTicket />} />
            <Route path="/ticket-confirmation" element={<TicketConfirmation />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignUpPage />} />
            <Route path="/forgot-password" element={
              <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center p-4">
                <div className="w-full max-w-md">
                  <div className="flex justify-between items-center mb-8">
                    <img
                      src={logo}
                      alt="NMYSG Logo"
                      className="h-10 md:h-12 object-contain"
                    />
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
                    <img
                      src={logo}
                      alt="NMYSG Logo"
                      className="h-10 md:h-12 object-contain"
                    />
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
              <Route path="/payments" element={<Payments />} />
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
              <Route path="/profile/:userId" element={<Profile />} />
              <Route path="/eventSignup" element={<EventSignup />} />
              <Route path="/purchaseHistory" element={<PurchaseHistory />} />
              <Route path="/myContent" element={<MyContent />} />
              <Route path="/refund" element={<RefundForm />} />
              <Route path="/ambassador" element={<Ambassador />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/admin/event-form" element={<EventForm />} />
              <Route path="/editor" element={<EditorDashboard />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App
