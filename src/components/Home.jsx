import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { ThemeToggle } from './ThemeToggle'
import imgGolf201c1 from '../assets/images/homepage/IMG_golf_201c1.jpg'
import imgGolf202 from '../assets/images/homepage/IMG_golf_202.jpeg'
import imgBouldersPar3 from '../assets/images/homepage/Boulders_Par_3.jpg'
import nmysgLogo from '../assets/images/NMYSG_logo.png'

export const Home = () => {
  const { user } = useAuth()
  const [enableJackpot, setEnableJackpot] = useState(true)

  // Homepage images - imported so Vite can optimize them during build
  const images = [
    {
      src: imgGolf201c1,
      alt: 'Golf image 201c1'
    },
    {
      src: imgGolf202,
      alt: 'Golf image 202'
    },
    {
      src: imgBouldersPar3,
      alt: 'Boulders Par 3'
    }
  ]

  // Randomly select one image on page load
  const [selectedImageIndex] = useState(() => Math.floor(Math.random() * images.length))
  const selectedImage = images[selectedImageIndex]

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
        {/* Layout for different screen sizes */}
        <div className="flex flex-col md:flex-row xl:flex-col gap-6">
          {/* Images Section */}
          <div className="flex flex-col md:w-1/2 xl:w-full">
            {/* Single random image - shown below 700px and above 1200px */}
            <div className="mb-12 block xl:block md:hidden">
              <div className="relative w-full h-96 md:h-[500px] rounded-lg overflow-hidden">
                <img
                  src={selectedImage.src}
                  alt={selectedImage.alt}
                  className="w-full h-full object-cover rounded-lg"
                  onError={(e) => {
                    // Fallback to placeholder if image doesn't exist
                    e.target.style.display = 'none'
                    e.target.parentElement.innerHTML = `
                      <div class="flex items-center justify-center h-full bg-gray-200 dark:bg-gray-700 rounded-lg">
                        <p class="text-gray-500 dark:text-gray-400 text-lg">${selectedImage.alt}</p>
                      </div>
                    `
                  }}
                />
              </div>
            </div>

            {/* Two images - shown between 700px and 1200px */}
            <div className="hidden md:flex xl:hidden flex-col gap-6">
              {images.map((image, index) => (
                <div key={index} className="relative w-full h-64 rounded-lg overflow-hidden">
                  <img
                    src={image.src}
                    alt={image.alt}
                    className="w-full h-full object-cover rounded-lg"
                    onError={(e) => {
                      // Fallback to placeholder if image doesn't exist
                      e.target.style.display = 'none'
                      e.target.parentElement.innerHTML = `
                        <div class="flex items-center justify-center h-full bg-gray-200 dark:bg-gray-700 rounded-lg">
                          <p class="text-gray-500 dark:text-gray-400 text-lg">${image.alt}</p>
                        </div>
                      `
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Navigation Links */}
          <div className="md:w-1/2 xl:w-full">
            <div className="grid grid-cols-1 md:grid-cols-1 xl:grid-cols-2 gap-6 max-w-4xl xl:mx-auto">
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

          {enableJackpot && (

            <div
              key="jackpot-button"
              className="group relative bg-gray-400 dark:bg-gray-600 text-white font-medium rounded-lg p-6 shadow-lg opacity-75 cursor-not-allowed"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold mb-2">Jackpot</h3>
                  <p className="text-gray-200 dark:text-gray-300">Coming Soon</p>
                </div>
                <svg
                  className="w-8 h-8"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          )}

          <Link
            to="/help"
            className={`group relative bg-gray-600 hover:bg-gray-700 text-white font-medium rounded-lg p-6 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl ${!enableJackpot ? 'col-span-1 xl:col-span-2' : ''}`}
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
          </div>
        </div>

        {/* Additional content or footer can go here */}
      </main>
    </div>
  )
}