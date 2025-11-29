import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { ThemeToggle } from './ThemeToggle'
import logo from '../assets/images/NMYSG_logo.png'

export const Help = () => {
  const { user } = useAuth()
  return (
    <div className="min-h-screen bg-white dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <Link to="/" className="flex items-center">
              <img
                src={logo}
                alt="NMYSG Logo"
                className="h-10 md:h-12 object-contain"
              />
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8">
          <h1 className="text-4xl font-bold mb-6 text-gray-900 dark:text-gray-100">
            Frequently Asked Questions
          </h1>

          <p className="text-gray-700 dark:text-gray-300 mb-8">
            Please reach us at{' '}
            <a
              href="mailto:info@nevermissyourshotgolf.com"
              className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 underline"
            >
              info@nevermissyourshotgolf.com
            </a>{' '}
            if you cannot find an answer to your question.
          </p>

          {/* FAQ Section */}
          <section className="mb-8">
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-medium mb-2 text-gray-900 dark:text-gray-100">
                  Where can I find Never Miss Your Shot Golf?
                </h3>
                <p className="text-gray-700 dark:text-gray-300">
                  Check out our locations list on our App or under the Golfer Experience, Locations section
                </p>
              </div>

              <div>
                <h3 className="text-xl font-medium mb-2 text-gray-900 dark:text-gray-100">
                  Do you offer golf lessons?
                </h3>
                <p className="text-gray-700 dark:text-gray-300">
                  No, we are not a golf instruction company.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-medium mb-2 text-gray-900 dark:text-gray-100">
                  What is your refund policy?
                </h3>
                <p className="text-gray-700 dark:text-gray-300">
                  Check out refund policy page under the Contact Us section.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-medium mb-2 text-gray-900 dark:text-gray-100">
                  How do I register for an event?
                </h3>
                <p className="text-gray-700 dark:text-gray-300">
                  First, create an account or log in to your existing account. Then navigate to the Event Signup page to browse available events and complete your registration with payment.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-medium mb-2 text-gray-900 dark:text-gray-100">
                  Do I need to upload a photo?
                </h3>
                <p className="text-gray-700 dark:text-gray-300">
                  Yes, when registering for an event, you'll be asked to take or upload a selfie photo. This photo is used by our NMYSG cameras for event identification and tracking.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-medium mb-2 text-gray-900 dark:text-gray-100">
                  How can I view my purchase history?
                </h3>
                <p className="text-gray-700 dark:text-gray-300">
                  Once logged in, you can access your Purchase History from the dashboard to view all your past event registrations and payments.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-medium mb-2 text-gray-900 dark:text-gray-100">
                  What payment methods are accepted?
                </h3>
                <p className="text-gray-700 dark:text-gray-300">
                  We accept various payment methods through our secure payment processing system. Your payment information is kept secure and encrypted.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-medium mb-2 text-gray-900 dark:text-gray-100">
                  I forgot my password. What should I do?
                </h3>
                <p className="text-gray-700 dark:text-gray-300">
                  Click on the "Forgot Password" link on the login page, and we'll send you instructions to reset your password via email.
                </p>
              </div>
            </div>
          </section>

          {/* Submit Ticket Section - Only visible to logged in users */}
          {user && (
            <section className="mb-8 pt-8 border-t border-gray-200 dark:border-gray-700">
              <div className="flex flex-col items-center justify-center text-center">
                <h3 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100">
                  Still need help?
                </h3>
                <p className="text-gray-700 dark:text-gray-300 mb-6 max-w-2xl">
                  If you couldn't find the answer to your question in our FAQ, please submit a help ticket and our support team will assist you.
                </p>
                <Link
                  to="/submit-ticket"
                  className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
                >
                  Submit a Ticket
                </Link>
              </div>
            </section>
          )}

          {/* Navigation */}
          <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
            <Link
              to="/"
              className="inline-flex items-center text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
            >
              <svg
                className="w-5 h-5 mr-2"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to Home
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
