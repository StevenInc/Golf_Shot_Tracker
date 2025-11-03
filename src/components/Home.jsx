import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
  import { useAuth } from '../contexts/AuthContext'
  import { ThemeToggle } from './ThemeToggle'
  import golferTeeOff from '../assets/images/homepage/golfer-tee-off.webp'
  import golferPutting from '../assets/images/homepage/golfer-putting.webp'
  import nmysgLogo from '../assets/images/NMYSG_logo.png'

export const Home = () => {
  const { user } = useAuth()
  const [currentImageIndex, setCurrentImageIndex] = useState(0)

  // Homepage images - imported so Vite can optimize them during build
  const images = [
    {
      src: golferTeeOff,
      alt: 'Golfer tee-off'
    },
    {
      src: golferPutting,
      alt: 'Golfer putting ball'
    }
  ]

  // Rotate images every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImageIndex((prevIndex) => (prevIndex + 1) % images.length)
    }, 5000)

    return () => clearInterval(interval)
  }, [images.length])

  // If user is logged in, redirect logic is handled in App.jsx
  return (
    <div className="min-h-screen bg-white dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex flex-col items-start">
              <img
                src={nmysgLogo}
                alt="NMYSG Logo"
                className="h-16 md:h-12 object-contain"
              />
              <p className="text-xl md:text-sm text-gray-600 dark:text-gray-400 mt-1">Never Miss Your Shot Golf</p>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Rotating Images Section */}
        <div className="mb-12">
          <div className="relative w-full h-96 md:h-[500px] rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-700">
            {images.map((image, index) => (
              <div
                key={index}
                className={`absolute inset-0 transition-opacity duration-1000 ${
                  index === currentImageIndex ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <img
                  src={image.src}
                  alt={image.alt}
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    // Fallback to placeholder if image doesn't exist
                    e.target.style.display = 'none'
                    e.target.parentElement.innerHTML = `
                      <div class="flex items-center justify-center h-full bg-gray-200 dark:bg-gray-700">
                        <p class="text-gray-500 dark:text-gray-400 text-lg">${image.alt}</p>
                      </div>
                    `
                  }}
                />
              </div>
            ))}
            {/* Image indicator dots */}
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-2">
              {images.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentImageIndex(index)}
                  className={`w-2 h-2 rounded-full transition-all ${
                    index === currentImageIndex
                      ? 'bg-white w-8'
                      : 'bg-white/50 hover:bg-white/75'
                  }`}
                  aria-label={`Go to image ${index + 1}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          <Link
            to="/signup"
            className="group relative bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg p-6 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold mb-2">User Registration</h3>
                <p className="text-blue-100">Create a new account to get started</p>
              </div>
              <svg
                className="w-8 h-8 transform group-hover:translate-x-1 transition-transform"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </div>
          </Link>

          <Link
            to="/login"
            className="group relative bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg p-6 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold mb-2">User Login</h3>
                <p className="text-green-100">Sign in to your account</p>
              </div>
              <svg
                className="w-8 h-8 transform group-hover:translate-x-1 transition-transform"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
              </svg>
            </div>
          </Link>

          {/* Jackpot page - Hidden for v1 */}
          {false && (
            <Link
              to="/jackpot"
              className="group relative bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg p-6 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold mb-2">Jackpot</h3>
                  <p className="text-purple-100">Check out the jackpot prizes</p>
                </div>
                <svg
                  className="w-8 h-8 transform group-hover:translate-x-1 transition-transform"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </Link>
          )}

          <Link
            to="/help"
            className="group relative bg-gray-600 hover:bg-gray-700 text-white font-medium rounded-lg p-6 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold mb-2">Help / About Us</h3>
                <p className="text-gray-100">Learn more about NMYSG</p>
              </div>
              <svg
                className="w-8 h-8 transform group-hover:translate-x-1 transition-transform"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </Link>
        </div>

        {/* Additional content or footer can go here */}
      </main>
    </div>
  )
}