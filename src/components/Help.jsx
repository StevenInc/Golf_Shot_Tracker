import { Link } from 'react-router-dom'
import { ThemeToggle } from './ThemeToggle'
import logo from '../assets/images/NMYSG_logo.png'

export const Help = () => {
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
            Help / About Us
          </h1>

          {/* About Us Section */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-gray-100">
              About NMYSG
            </h2>
            <p className="text-gray-700 dark:text-gray-300 mb-4 leading-relaxed">
              Welcome to NMYSG! We are dedicated to providing an exceptional golfing experience
              for our members. Our platform allows you to register for events, track your
              purchase history, and participate in various golf tournaments and activities.
            </p>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              Whether you're a seasoned golfer or just starting out, NMYSG offers something for
              everyone. Join our community and discover the joy of golf!
            </p>
          </section>

          {/* Help Section */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-gray-100">
              Frequently Asked Questions
            </h2>

            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-medium mb-2 text-gray-900 dark:text-gray-100">
                  How do I register for an event?
                </h3>
                <p className="text-gray-700 dark:text-gray-300">
                  First, create an account or log in to your existing account. Then navigate to
                  the Event Signup page to browse available events and complete your registration
                  with payment.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-medium mb-2 text-gray-900 dark:text-gray-100">
                  Do I need to upload a photo?
                </h3>
                <p className="text-gray-700 dark:text-gray-300">
                  Yes, when registering for an event, you'll be asked to take or upload a selfie
                  photo. This photo is used by our NMYSG cameras for event identification and
                  tracking.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-medium mb-2 text-gray-900 dark:text-gray-100">
                  How can I view my purchase history?
                </h3>
                <p className="text-gray-700 dark:text-gray-300">
                  Once logged in, you can access your Purchase History from the dashboard to view
                  all your past event registrations and payments.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-medium mb-2 text-gray-900 dark:text-gray-100">
                  What payment methods are accepted?
                </h3>
                <p className="text-gray-700 dark:text-gray-300">
                  We accept various payment methods through our secure payment processing system.
                  Your payment information is kept secure and encrypted.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-medium mb-2 text-gray-900 dark:text-gray-100">
                  I forgot my password. What should I do?
                </h3>
                <p className="text-gray-700 dark:text-gray-300">
                  Click on the "Forgot Password" link on the login page, and we'll send you
                  instructions to reset your password via email.
                </p>
              </div>
            </div>
          </section>

          {/* Contact Section */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-gray-100">
              Contact Us
            </h2>
            <p className="text-gray-700 dark:text-gray-300 mb-4">
              If you need additional assistance or have questions that aren't covered here,
              please don't hesitate to reach out to our support team.
            </p>
            <p className="text-gray-700 dark:text-gray-300">
              We're here to help make your golfing experience as smooth and enjoyable as possible.
            </p>
          </section>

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
