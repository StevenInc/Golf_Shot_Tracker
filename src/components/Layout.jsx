import { useState, useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Header } from './Header'

export const Layout = () => {
  const { profile } = useAuth()
  const [hasProfileData, setHasProfileData] = useState(false)

  // Update hasProfileData when profile changes
  useEffect(() => {
    const hasData = profile?.first_name &&
                   profile?.last_name &&
                   profile?.nick_name &&
                   profile?.email
    setHasProfileData(!!hasData)
  }, [profile])

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900">
      <Header hasProfile={hasProfileData} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
    </div>
  )
}
