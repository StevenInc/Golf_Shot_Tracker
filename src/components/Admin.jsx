import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { Navigate, useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { formatPhoneNumber } from '../lib/phoneUtils'
import { AddCourse } from './AddCourse'

export const Admin = () => {
  const { profile, user, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [activeView, setActiveView] = useState('users') // 'users', 'events', 'courses', 'tickets', 'refunds', or 'sales'
  const [searchQuery, setSearchQuery] = useState('')
  const [searchType, setSearchType] = useState('email') // 'email' or 'phone'
  const [users, setUsers] = useState([])
  const [searchLoading, setSearchLoading] = useState(false)
  const [error, setError] = useState(null)
  const [selectedImage, setSelectedImage] = useState(null)
  const [activeFilter, setActiveFilter] = useState(null) // 'admins', 'ambassadors', 'clients', 'users'
  const [updatingUsers, setUpdatingUsers] = useState(new Set()) // Track users being updated
  const [events, setEvents] = useState([])
  const [eventsLoading, setEventsLoading] = useState(false)
  const [archivingEvents, setArchivingEvents] = useState(new Set()) // Track events being archived
  const [eventSearchQuery, setEventSearchQuery] = useState('')
  const [showArchivedEvents, setShowArchivedEvents] = useState(false) // Toggle between active and archived events
  const [courses, setCourses] = useState([])
  const [coursesLoading, setCoursesLoading] = useState(false)
  const [courseSearchQuery, setCourseSearchQuery] = useState('')
  const [editingCourse, setEditingCourse] = useState(null) // Course being edited
  const [editingCourseName, setEditingCourseName] = useState('')
  const [deletingCourses, setDeletingCourses] = useState(new Set()) // Track courses being deleted
  const [tickets, setTickets] = useState([])
  const [ticketsLoading, setTicketsLoading] = useState(false)

  const [resolvingTickets, setResolvingTickets] = useState(new Set()) // Track tickets being resolved
  const [openTicketCount, setOpenTicketCount] = useState(0)
  const [refunds, setRefunds] = useState([])
  const [refundsLoading, setRefundsLoading] = useState(false)
  const [refundSearchQuery, setRefundSearchQuery] = useState('')
  const [updatingRefunds, setUpdatingRefunds] = useState(new Set()) // Track refunds being updated
  const [pendingRefundCount, setPendingRefundCount] = useState(0)
  const [refundStatusFilter, setRefundStatusFilter] = useState('pending') // 'pending', 'refunded', 'rejected'
  const [salesHistory, setSalesHistory] = useState([])
  const [salesLoading, setSalesLoading] = useState(false)
  const [salesSearchQuery, setSalesSearchQuery] = useState('')


  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center">
        <div className="text-gray-900 dark:text-gray-100">Loading...</div>
      </div>
    )
  }

  // Redirect if user is not an admin
  if (!user || !profile?.isadmin) {
    return <Navigate to="/dashboard" replace />
  }

  // Handle activeView from location state (when returning from EventForm)
  useEffect(() => {
    if (location.state?.activeView) {
      const targetView = location.state.activeView
      setActiveView(targetView)

      // Handle search trigger from Sales History navigation
      if (location.state.triggerSearch && location.state.searchQuery) {
        const query = location.state.searchQuery
        const type = location.state.searchType || 'phone'

        setSearchQuery(query)
        setSearchType(type)

        // Execute search immediately
        executeSearch(query, type)

        // Clear the state to avoid re-triggering
        window.history.replaceState({}, document.title)
      } else if (targetView === 'events' && user) {
        // Reload events if returning to events view
        // Use setTimeout to ensure state update happens first
        setTimeout(() => {
          loadEvents()
        }, 0)
        // Clear the state to avoid setting it again on next render
        window.history.replaceState({}, document.title)
      } else {
        // Clear the state to avoid setting it again on next render
        window.history.replaceState({}, document.title)
      }
    }
  }, [location.state, user])

  // Load events when Events tab is active
  useEffect(() => {
    if (activeView === 'events' && user) {
      loadEvents()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeView, user])

  // Load courses when Courses tab is active
  useEffect(() => {
    if (activeView === 'courses' && user) {
      loadCourses()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeView, user])

  // Load tickets when Tickets tab is active
  useEffect(() => {
    if (activeView === 'tickets' && user) {
      loadTickets()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeView, user])

  // Load refunds when Refunds tab is active or filter changes
  useEffect(() => {
    if (activeView === 'refunds' && user) {
      loadRefunds()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeView, user, refundStatusFilter])

  // Load sales history when Sales tab is active
  useEffect(() => {
    if (activeView === 'sales' && user) {
      loadSalesHistory()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeView, user])

  // Fetch open ticket count on mount
  useEffect(() => {
    if (user) {
      fetchOpenTicketCount()
      fetchPendingRefundCount()
    }
  }, [user])

  const fetchOpenTicketCount = async () => {
    try {
      const { count, error: countError } = await supabase
        .from('help_tickets')
        .select('*', { count: 'exact', head: true })
        .eq('is_open', true)

      if (countError) throw countError
      setOpenTicketCount(count || 0)
    } catch (err) {
      console.error('Error fetching ticket count:', err)
    }
  }

  const fetchPendingRefundCount = async () => {
    try {
      const { count, error: countError } = await supabase
        .from('refund_requests')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending')

      if (countError) throw countError
      setPendingRefundCount(count || 0)
    } catch (err) {
      console.error('Error fetching refund count:', err)
    }
  }

  const loadEvents = async () => {
    try {
      setEventsLoading(true)
      setError(null)

      // Fetch all events with their course information
      const { data, error: fetchError } = await supabase
        .from('events')
        .select(`
          id,
          course_id,
          name,
          price,
          description,
          is_archived,
          expiration_date,
          created_at,
          updated_at,
          course!course_id (
            id,
            name
          )
        `)
        .order('created_at', { ascending: false })

      if (fetchError) throw fetchError
      setEvents(data || [])
    } catch (err) {
      console.error('Error loading events:', err)
      setError(`Failed to load events: ${err.message}`)
    } finally {
      setEventsLoading(false)
    }
  }

  const handleArchiveEvent = async (eventId, currentArchivedStatus) => {
    try {
      setArchivingEvents(prev => new Set(prev).add(eventId))
      setError(null)

      const newArchivedStatus = !currentArchivedStatus

      const { data, error: updateError } = await supabase
        .from('events')
        .update({ is_archived: newArchivedStatus })
        .eq('id', eventId)
        .select()
        .single()

      if (updateError) throw updateError

      // Update the event in the local state
      setEvents(prevEvents =>
        prevEvents.map(event =>
          event.id === eventId
            ? { ...event, is_archived: newArchivedStatus }
            : event
        )
      )
    } catch (err) {
      console.error('Error archiving event:', err)
      setError(`Failed to ${currentArchivedStatus ? 'unarchive' : 'archive'} event: ${err.message}`)
    } finally {
      setArchivingEvents(prev => {
        const next = new Set(prev)
        next.delete(eventId)
        return next
      })
    }
  }

  const handleEditEvent = (event) => {
    navigate('/admin/event-form', {
      state: {
        eventData: {
          id: event.id,
          course_id: event.course_id,
          name: event.name,
          price: event.price,
          description: event.description,
          is_archived: event.is_archived,
          expiration_date: event.expiration_date
        }
      }
    })
  }

  const handleCreateEvent = () => {
    navigate('/admin/event-form')
  }

  const loadCourses = async () => {
    try {
      setCoursesLoading(true)
      setError(null)

      const { data, error: fetchError } = await supabase
        .from('course')
        .select('*')
        .order('name')

      if (fetchError) throw fetchError
      setCourses(data || [])
    } catch (err) {
      console.error('Error loading courses:', err)
      setError(`Failed to load courses: ${err.message}`)
    } finally {
      setCoursesLoading(false)
    }
  }

  const handleEditCourse = (course) => {
    setEditingCourse(course)
    setEditingCourseName(course.name)
  }

  const handleSaveCourse = async () => {
    if (!editingCourseName.trim()) {
      setError('Course name is required')
      return
    }

    try {
      setError(null)

      const { error: updateError } = await supabase
        .from('course')
        .update({
          name: editingCourseName.trim(),
          updated_at: new Date().toISOString()
        })
        .eq('id', editingCourse.id)

      if (updateError) throw updateError

      // Reload courses
      await loadCourses()
      setEditingCourse(null)
      setEditingCourseName('')
    } catch (err) {
      console.error('Error updating course:', err)
      setError(`Failed to update course: ${err.message}`)
    }
  }

  const handleDeleteCourse = async (courseId) => {
    if (!window.confirm('Are you sure you want to delete this course? This action cannot be undone.')) {
      return
    }

    try {
      setDeletingCourses(prev => new Set(prev).add(courseId))
      setError(null)

      const { error: deleteError } = await supabase
        .from('course')
        .delete()
        .eq('id', courseId)

      if (deleteError) throw deleteError

      // Reload courses
      await loadCourses()
    } catch (err) {
      console.error('Error deleting course:', err)
      setError(`Failed to delete course: ${err.message}`)
    } finally {
      setDeletingCourses(prev => {
        const next = new Set(prev)
        next.delete(courseId)
        return next
      })
    }
  }

  const loadTickets = async () => {
    try {
      setTicketsLoading(true)
      setError(null)

      const { data, error: fetchError } = await supabase
        .from('help_tickets')
        .select('*')
        .eq('is_open', true)
        .order('created_at', { ascending: false })

      if (fetchError) throw fetchError
      setTickets(data || [])
      // Update count as well since we have the data
      setOpenTicketCount(data?.length || 0)
    } catch (err) {
      console.error('Error loading tickets:', err)
      setError(`Failed to load tickets: ${err.message}`)
    } finally {
      setTicketsLoading(false)
    }
  }

  const handleResolveTicket = async (ticketId) => {
    try {
      setResolvingTickets(prev => new Set(prev).add(ticketId))
      setError(null)

      const { error: updateError } = await supabase
        .from('help_tickets')
        .update({
          is_open: false,
          closed_by: user.id,
          closed_at: new Date().toISOString()
        })
        .eq('id', ticketId)

      if (updateError) throw updateError

      // Remove the ticket from the local state
      setTickets(prevTickets => prevTickets.filter(t => t.id !== ticketId))
      // Decrement the count
      setOpenTicketCount(prev => Math.max(0, prev - 1))
    } catch (err) {
      console.error('Error resolving ticket:', err)
      setError(`Failed to resolve ticket: ${err.message}`)
    } finally {
      setResolvingTickets(prev => {
        const next = new Set(prev)
        next.delete(ticketId)
        return next
      })
    }
  }

  const loadRefunds = async () => {
    try {
      setRefundsLoading(true)
      setError(null)

      const { data, error: fetchError } = await supabase
        .from('refund_requests')
        .select('*')
        .eq('status', refundStatusFilter)
        .order('created_at', { ascending: false })

      if (fetchError) throw fetchError
      setRefunds(data || [])
      // Only update pending count if we're viewing pending refunds
      if (refundStatusFilter === 'pending') {
        setPendingRefundCount(data?.length || 0)
      }
    } catch (err) {
      console.error('Error loading refunds:', err)
      setError(`Failed to load refunds: ${err.message}`)
    } finally {
      setRefundsLoading(false)
    }
  }

  const handleUpdateRefundStatus = async (refundId, newStatus) => {
    try {
      setUpdatingRefunds(prev => new Set(prev).add(refundId))
      setError(null)

      const { error: updateError } = await supabase
        .from('refund_requests')
        .update({
          status: newStatus,
          updated_at: new Date().toISOString(),
          updated_by: user.id
        })
        .eq('id', refundId)

      if (updateError) throw updateError

      // Remove the refund from the local state since we only show pending refunds
      setRefunds(prevRefunds => prevRefunds.filter(refund => refund.id !== refundId))
      // Decrement the count
      setPendingRefundCount(prev => Math.max(0, prev - 1))
    } catch (err) {
      console.error('Error updating refund status:', err)
      setError(`Failed to update refund status: ${err.message}`)
    } finally {
      setUpdatingRefunds(prev => {
        const next = new Set(prev)
        next.delete(refundId)
        return next
      })
    }
  }


  const loadSalesHistory = async () => {
    try {
      setSalesLoading(true)
      setError(null)

      // 1. Fetch payment history with course and event info
      const { data: payments, error: fetchError } = await supabase
        .from('payment_history')
        .select(`
          id,
          payment_date,
          amount_paid,
          user_id,
          course:course_id (
            id,
            name
          ),
          events:event_id (
            id,
            name
          )
        `)
        .order('payment_date', { ascending: false })

      if (fetchError) throw fetchError

      if (!payments || payments.length === 0) {
        setSalesHistory([])
        return
      }

      // 2. Fetch user profiles for these payments
      const userIds = [...new Set(payments.map(p => p.user_id))]

      const { data: profiles, error: profileError } = await supabase
        .from('user_profile')
        .select('id, phone, first_name, last_name, nick_name, email')
        .in('id', userIds)

      if (profileError) throw profileError

      // 3. Merge data
      const profileMap = new Map(profiles.map(p => [p.id, p]))

      const mergedHistory = payments.map(payment => ({
        ...payment,
        user_profile: profileMap.get(payment.user_id) || null
      }))

      setSalesHistory(mergedHistory)
    } catch (err) {
      console.error('Error loading sales history:', err)
      setError(`Failed to load sales history: ${err.message}`)
    } finally {
      setSalesLoading(false)
    }
  }



  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  // Helper function to fetch selfies for users and merge them
  const fetchUsersWithSelfies = async (profiles) => {
    if (!profiles || profiles.length === 0) return []

    // Get all user IDs
    const userIds = profiles.map(p => p.id)

    // Fetch the latest selfie image for each user from event_registrations
    const { data: latestSelfies, error: selfieError } = await supabase
      .from('event_registrations')
      .select('user_id, selfie_image_url, updated_at')
      .in('user_id', userIds)
      .not('selfie_image_url', 'is', null)
      .order('updated_at', { ascending: false })

    if (selfieError) {
      console.error('Error fetching selfies:', selfieError)
      // Continue without selfies if there's an error
    }

    // Create a map of user_id to their latest selfie
    const selfieMap = new Map()
    if (latestSelfies) {
      latestSelfies.forEach(reg => {
        if (!selfieMap.has(reg.user_id) && reg.selfie_image_url) {
          selfieMap.set(reg.user_id, reg.selfie_image_url)
        }
      })
    }

    // Add selfie_image_url to each profile
    return profiles.map(profile => ({
      ...profile,
      selfie_image_url: selfieMap.get(profile.id) || null
    }))
  }

  const executeSearch = async (query, type) => {
    if (!query.trim()) {
      setError('Please enter a phone number or email')
      return
    }

    try {
      setSearchLoading(true)
      setError(null)
      setUsers([])

      // Query user_profile table
      let profiles = []

      if (type === 'email') {
        // Search by email (case-insensitive partial match)
        const { data, error: profileError } = await supabase
          .from('user_profile')
          .select('id, nick_name, first_name, last_name, email, phone, isadmin, isambassador, is_editor, created_at, updated_at')
          .ilike('email', `%${query.trim()}%`)

        if (profileError) throw profileError
        profiles = data || []
      } else {
        // For phone search, try both formatted and raw input
        const formattedPhone = formatPhoneNumber(query.trim())
        const rawQuery = query.trim()

        // Try exact match first
        const { data: exactMatch, error: exactError } = await supabase
          .from('user_profile')
          .select('id, nick_name, first_name, last_name, email, phone, isadmin, isambassador, is_editor, created_at, updated_at')
          .eq('phone', formattedPhone)

        if (exactError) throw exactError

        // Try partial match if no exact match or if we want to include both
        const { data: partialMatch, error: partialError } = await supabase
          .from('user_profile')
          .select('id, nick_name, first_name, last_name, email, phone, isadmin, isambassador, is_editor, created_at, updated_at')
          .ilike('phone', `%${rawQuery}%`)

        if (partialError) throw partialError

        // Combine results and remove duplicates
        const allMatches = [...(exactMatch || []), ...(partialMatch || [])]
        const uniqueProfiles = Array.from(
          new Map(allMatches.map(p => [p.id, p])).values()
        )
        profiles = uniqueProfiles
      }

      if (!profiles || profiles.length === 0) {
        setError('No users found matching your search')
        return
      }

      const profilesWithSelfies = await fetchUsersWithSelfies(profiles)
      setUsers(profilesWithSelfies)
      setActiveFilter(null)
    } catch (err) {
      console.error('Error searching users:', err)
      setError('Failed to search users. Please try again.')
    } finally {
      setSearchLoading(false)
    }
  }

  const handleSearch = async (e) => {
    e.preventDefault()
    await executeSearch(searchQuery, searchType)
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A'
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getUserDisplayName = (user) => {
    return user.nick_name ||
      `${user.first_name || ''} ${user.last_name || ''}`.trim() ||
      user.email ||
      user.phone ||
      'N/A'
  }

  const toggleAmbassadorStatus = async (userId, currentStatus) => {
    try {
      setUpdatingUsers(prev => new Set(prev).add(userId))
      setError(null)

      const newStatus = !currentStatus

      const { data, error: updateError } = await supabase
        .from('user_profile')
        .update({ isambassador: newStatus })
        .eq('id', userId)
        .select()
        .single()

      if (updateError) throw updateError

      // Update the user in the local state
      setUsers(prevUsers =>
        prevUsers.map(user =>
          user.id === userId
            ? { ...user, isambassador: newStatus }
            : user
        )
      )
    } catch (err) {
      console.error('Error updating ambassador status:', err)
      setError(`Failed to update ambassador status: ${err.message}`)
    } finally {
      setUpdatingUsers(prev => {
        const next = new Set(prev)
        next.delete(userId)
        return next
      })
    }
  }

  const toggleEditorStatus = async (userId, currentStatus) => {
    try {
      setUpdatingUsers(prev => new Set(prev).add(userId))
      setError(null)

      const newStatus = !currentStatus

      const { data, error: updateError } = await supabase
        .from('user_profile')
        .update({ is_editor: newStatus })
        .eq('id', userId)
        .select()
        .single()

      if (updateError) throw updateError

      // Update the user in the local state
      setUsers(prevUsers =>
        prevUsers.map(user =>
          user.id === userId
            ? { ...user, is_editor: newStatus }
            : user
        )
      )
    } catch (err) {
      console.error('Error updating editor status:', err)
      setError(`Failed to update editor status: ${err.message}`)
    } finally {
      setUpdatingUsers(prev => {
        const next = new Set(prev)
        next.delete(userId)
        return next
      })
    }
  }

  const handleFilter = async (filterType) => {
    try {
      setSearchLoading(true)
      setError(null)
      setUsers([])
      setSearchQuery('')
      setActiveFilter(filterType)

      let profiles = []

      switch (filterType) {
        case 'admins':
          // Fetch all admins
          const { data: admins, error: adminsError } = await supabase
            .from('user_profile')
            .select('id, nick_name, first_name, last_name, email, phone, isadmin, isambassador, is_editor, created_at, updated_at')
            .eq('isadmin', true)
            .order('created_at', { ascending: false })

          if (adminsError) throw adminsError
          profiles = admins || []
          break

        case 'ambassadors':
          // Fetch all ambassadors
          const { data: ambassadors, error: ambassadorsError } = await supabase
            .from('user_profile')
            .select('id, nick_name, first_name, last_name, email, phone, isadmin, isambassador, is_editor, created_at, updated_at')
            .eq('isambassador', true)
            .order('created_at', { ascending: false })

          if (ambassadorsError) throw ambassadorsError
          profiles = ambassadors || []
          break

        case 'clients':
          // Fetch all users that have paid (have event_registrations with payment_status = 'paid' or 'Checked_In')
          const { data: paidRegistrations, error: paidError } = await supabase
            .from('event_registrations')
            .select('user_id')
            .in('payment_status', ['paid', 'Checked_In'])
            .eq('is_archived', false)

          if (paidError) throw paidError

          // Get unique user IDs who have paid
          const paidUserIds = [...new Set((paidRegistrations || []).map(r => r.user_id))]

          if (paidUserIds.length === 0) {
            profiles = []
          } else {
            const { data: clients, error: clientsError } = await supabase
              .from('user_profile')
              .select('id, nick_name, first_name, last_name, email, phone, isadmin, isambassador, is_editor, created_at, updated_at')
              .in('id', paidUserIds)
              .order('created_at', { ascending: false })

            if (clientsError) throw clientsError
            profiles = clients || []
          }
          break

        case 'users':
          // Fetch all unpaid users that are not admins and not ambassadors
          // First, get all users who have paid
          const { data: allPaidRegs, error: allPaidError } = await supabase
            .from('event_registrations')
            .select('user_id')
            .in('payment_status', ['paid', 'Checked_In'])
            .eq('is_archived', false)

          if (allPaidError) throw allPaidError

          const paidIds = new Set((allPaidRegs || []).map(r => r.user_id))

          // Fetch all users that are not admins and not ambassadors
          const { data: allUsers, error: allUsersError } = await supabase
            .from('user_profile')
            .select('id, nick_name, first_name, last_name, email, phone, isadmin, isambassador, is_editor, created_at, updated_at')
            .eq('isadmin', false)
            .eq('isambassador', false)
            .order('created_at', { ascending: false })

          if (allUsersError) throw allUsersError

          // Filter out users who have paid
          profiles = (allUsers || []).filter(user => !paidIds.has(user.id))
          break

        default:
          profiles = []
      }

      if (!profiles || profiles.length === 0) {
        setError(`No ${filterType} found`)
        return
      }

      const profilesWithSelfies = await fetchUsersWithSelfies(profiles)
      setUsers(profilesWithSelfies)
    } catch (err) {
      console.error(`Error fetching ${filterType}:`, err)
      setError(`Failed to fetch ${filterType}. Please try again.`)
    } finally {
      setSearchLoading(false)
    }
  }

  return (
    <div>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100">
          Admin Dashboard
        </h2>

        {/* Menu Navigation */}
        <div className="flex gap-3 mb-6 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
          <button
            onClick={() => setActiveView('tickets')}
            className={`px-6 py-3 font-medium transition-colors border-b-2 ${activeView === 'tickets'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
          >
            Tickets
            {openTicketCount > 0 && (
              <span className="ml-2 px-2 py-0.5 text-xs font-bold bg-red-600 text-white rounded-full">
                {openTicketCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveView('refunds')}
            className={`px-6 py-3 font-medium transition-colors border-b-2 ${activeView === 'refunds'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
          >
            Refunds
            {pendingRefundCount > 0 && (
              <span className="ml-2 px-2 py-0.5 text-xs font-bold bg-red-600 text-white rounded-full">
                {pendingRefundCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveView('users')}
            className={`px-6 py-3 font-medium transition-colors border-b-2 ${activeView === 'users'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
          >
            Users
          </button>
          <button
            onClick={() => setActiveView('events')}
            className={`px-6 py-3 font-medium transition-colors border-b-2 ${activeView === 'events'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
          >
            Events
          </button>
          <button
            onClick={() => setActiveView('courses')}
            className={`px-6 py-3 font-medium transition-colors border-b-2 ${activeView === 'courses'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
          >
            Courses
          </button>
          <button
            onClick={() => setActiveView('sales')}
            className={`px-6 py-3 font-medium transition-colors border-b-2 ${activeView === 'sales'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
          >
            Sales History
          </button>
        </div>

        {/* Users View */}
        {activeView === 'users' && (
          <>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Search for user profiles by phone number or email address, or use quick links to filter users.
            </p>

            {/* Quick Links */}
            <div className="flex flex-wrap gap-3 mt-4">
              <button
                onClick={() => handleFilter('admins')}
                disabled={searchLoading}
                className={`px-4 py-2 rounded-md font-medium transition-colors ${activeFilter === 'admins'
                  ? 'bg-red-600 text-white'
                  : 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 hover:bg-red-200 dark:hover:bg-red-800'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                Admins
              </button>
              <button
                onClick={() => handleFilter('ambassadors')}
                disabled={searchLoading}
                className={`px-4 py-2 rounded-md font-medium transition-colors ${activeFilter === 'ambassadors'
                  ? 'bg-blue-600 text-white'
                  : 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 hover:bg-blue-200 dark:hover:bg-blue-800'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                Ambassadors
              </button>
              <button
                onClick={() => handleFilter('clients')}
                disabled={searchLoading}
                className={`px-4 py-2 rounded-md font-medium transition-colors ${activeFilter === 'clients'
                  ? 'bg-green-600 text-white'
                  : 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 hover:bg-green-200 dark:hover:bg-green-800'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                Clients
              </button>
              <button
                onClick={() => handleFilter('users')}
                disabled={searchLoading}
                className={`px-4 py-2 rounded-md font-medium transition-colors ${activeFilter === 'users'
                  ? 'bg-gray-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                Users
              </button>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
              <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">
                Search Users
              </h3>

              <form onSubmit={handleSearch} className="mb-4">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1">
                    <div className="flex gap-2 mb-2">
                      <label className="flex items-center">
                        <input
                          type="radio"
                          name="searchType"
                          value="email"
                          checked={searchType === 'email'}
                          onChange={(e) => setSearchType(e.target.value)}
                          className="mr-2"
                        />
                        <span className="text-gray-700 dark:text-gray-300">Email</span>
                      </label>
                      <label className="flex items-center ml-4">
                        <input
                          type="radio"
                          name="searchType"
                          value="phone"
                          checked={searchType === 'phone'}
                          onChange={(e) => setSearchType(e.target.value)}
                          className="mr-2"
                        />
                        <span className="text-gray-700 dark:text-gray-300">Phone</span>
                      </label>
                    </div>
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={searchType === 'email' ? 'Enter email address' : 'Enter phone number'}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={searchLoading}
                    className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium rounded-md transition-colors"
                  >
                    {searchLoading ? 'Searching...' : 'Search'}
                  </button>
                </div>
              </form>

              {error && (
                <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 rounded">
                  {error}
                </div>
              )}

              {!searchLoading && !error && users.length === 0 && searchQuery && (
                <p className="text-gray-600 dark:text-gray-400">
                  No users found matching your search.
                </p>
              )}
            </div>

            {users.length > 0 && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">
                  {activeFilter
                    ? `${activeFilter.charAt(0).toUpperCase() + activeFilter.slice(1)} (${users.length} ${users.length === 1 ? 'user' : 'users'})`
                    : `Search Results (${users.length} ${users.length === 1 ? 'user' : 'users'})`
                  }
                </h3>

                {/* Mobile/Tablet Card Layout */}
                <div className="lg:hidden space-y-4">
                  {users.map((userProfile) => (
                    <div
                      key={userProfile.id}
                      className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start gap-3">
                          {userProfile.selfie_image_url && (
                            <img
                              src={userProfile.selfie_image_url}
                              alt="Profile"
                              className="w-24 h-24 rounded-full object-cover border-2 border-gray-300 dark:border-gray-600 flex-shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
                              onClick={() => setSelectedImage(userProfile.selfie_image_url)}
                              onError={(e) => {
                                e.target.style.display = 'none'
                              }}
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-start gap-2 mb-1">
                              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 break-words">
                                {getUserDisplayName(userProfile)}
                              </p>
                              <div className="flex gap-2 flex-shrink-0">
                                {userProfile.isadmin && (
                                  <span className="px-2 py-1 text-xs font-semibold bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 rounded whitespace-nowrap">
                                    Admin
                                  </span>
                                )}
                                {userProfile.isambassador && (
                                  <span className="px-2 py-1 text-xs font-semibold bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded whitespace-nowrap">
                                    Ambassador
                                  </span>
                                )}
                                {userProfile.is_editor && (
                                  <span className="px-2 py-1 text-xs font-semibold bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 rounded whitespace-nowrap">
                                    Editor
                                  </span>
                                )}
                              </div>
                            </div>
                            {userProfile.email && (
                              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 break-words">
                                {userProfile.email}
                              </p>
                            )}
                            {userProfile.phone && (
                              <p className="text-xs text-gray-600 dark:text-gray-400 break-words">
                                {userProfile.phone}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="pt-2 border-t border-gray-200 dark:border-gray-600 flex flex-col gap-2">
                          <button
                            onClick={() => navigate(`/profile/${userProfile.id}`)}
                            className="w-full px-3 py-2 text-sm font-medium rounded-md transition-colors bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => toggleAmbassadorStatus(userProfile.id, userProfile.isambassador)}
                            disabled={updatingUsers.has(userProfile.id)}
                            className={`w-full px-3 py-2 text-sm font-medium rounded-md transition-colors ${userProfile.isambassador
                              ? 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 hover:bg-red-200 dark:hover:bg-red-800'
                              : 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 hover:bg-blue-200 dark:hover:bg-blue-800'
                              } disabled:opacity-50 disabled:cursor-not-allowed`}
                          >
                            {updatingUsers.has(userProfile.id)
                              ? 'Updating...'
                              : userProfile.isambassador
                                ? 'Remove Ambassador'
                                : 'Make Ambassador'}
                          </button>
                          <button
                            onClick={() => toggleEditorStatus(userProfile.id, userProfile.is_editor)}
                            disabled={updatingUsers.has(userProfile.id)}
                            className={`w-full px-3 py-2 text-sm font-medium rounded-md transition-colors ${userProfile.is_editor
                              ? 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 hover:bg-red-200 dark:hover:bg-red-800'
                              : 'bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 hover:bg-purple-200 dark:hover:bg-purple-800'
                              } disabled:opacity-50 disabled:cursor-not-allowed`}
                          >
                            {updatingUsers.has(userProfile.id)
                              ? 'Updating...'
                              : userProfile.is_editor
                                ? 'Remove Editor'
                                : 'Make Editor'}
                          </button>
                        </div>
                        <div className="pt-2 border-t border-gray-200 dark:border-gray-600 space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="text-xs text-gray-500 dark:text-gray-400">Created:</span>
                            <span className="text-xs text-gray-900 dark:text-gray-100">
                              {formatDate(userProfile.created_at)}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-xs text-gray-500 dark:text-gray-400">Updated:</span>
                            <span className="text-xs text-gray-900 dark:text-gray-100">
                              {formatDate(userProfile.updated_at)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table Layout */}
                <div className="hidden lg:block overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Name
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Email
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Phone
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Role
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Created
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Updated
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {users.map((userProfile) => (
                        <tr key={userProfile.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                            <div className="flex items-center gap-3">
                              {userProfile.selfie_image_url && (
                                <img
                                  src={userProfile.selfie_image_url}
                                  alt="Profile"
                                  className="w-20 h-20 rounded-full object-cover border-2 border-gray-300 dark:border-gray-600 flex-shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
                                  onClick={() => setSelectedImage(userProfile.selfie_image_url)}
                                  onError={(e) => {
                                    e.target.style.display = 'none'
                                  }}
                                />
                              )}
                              <div>
                                {getUserDisplayName(userProfile)}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                            {userProfile.email || 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                            {userProfile.phone || 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            <div className="flex gap-2">
                              {userProfile.isadmin && (
                                <span className="px-2 py-1 text-xs font-semibold bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 rounded">
                                  Admin
                                </span>
                              )}
                              {userProfile.isambassador && (
                                <span className="px-2 py-1 text-xs font-semibold bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded">
                                  Ambassador
                                </span>
                              )}
                              {userProfile.is_editor && (
                                <span className="px-2 py-1 text-xs font-semibold bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 rounded">
                                  Editor
                                </span>
                              )}
                              {!userProfile.isadmin && !userProfile.isambassador && (
                                <span className="text-gray-500 dark:text-gray-400">User</span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                            {formatDate(userProfile.created_at)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                            {formatDate(userProfile.updated_at)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            <div className="flex gap-2">
                              <button
                                onClick={() => navigate(`/profile/${userProfile.id}`)}
                                className="px-3 py-1.5 text-xs font-medium rounded-md transition-colors bg-blue-600 hover:bg-blue-700 text-white"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => toggleAmbassadorStatus(userProfile.id, userProfile.isambassador)}
                                disabled={updatingUsers.has(userProfile.id)}
                                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${userProfile.isambassador
                                  ? 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 hover:bg-red-200 dark:hover:bg-red-800'
                                  : 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 hover:bg-blue-200 dark:hover:bg-blue-800'
                                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                              >
                                {updatingUsers.has(userProfile.id)
                                  ? 'Updating...'
                                  : userProfile.isambassador
                                    ? 'Remove Ambassador'
                                    : 'Make Ambassador'}
                              </button>
                              <button
                                onClick={() => toggleEditorStatus(userProfile.id, userProfile.is_editor)}
                                disabled={updatingUsers.has(userProfile.id)}
                                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${userProfile.is_editor
                                  ? 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 hover:bg-red-200 dark:hover:bg-red-800'
                                  : 'bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 hover:bg-purple-200 dark:hover:bg-purple-800'
                                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                              >
                                {updatingUsers.has(userProfile.id)
                                  ? 'Updating...'
                                  : userProfile.is_editor
                                    ? 'Remove Editor'
                                    : 'Make Editor'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {/* Events View */}
        {activeView === 'events' && (
          <div className="mt-4">
            <div className="flex justify-between items-center mb-4">
              <p className="text-gray-600 dark:text-gray-400">
                Manage events and registrations.
              </p>
              <button
                onClick={handleCreateEvent}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-md transition-colors"
              >
                Create New Event
              </button>
            </div>

            {/* Toggle Switch for Active/Archived Events */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-1">
                    Event Status
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {showArchivedEvents ? 'Showing archived events' : 'Showing active events'}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showArchivedEvents}
                    onChange={(e) => setShowArchivedEvents(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                  <span className="ml-3 text-sm font-medium text-gray-900 dark:text-gray-300">
                    {showArchivedEvents ? 'Archived' : 'Active'}
                  </span>
                </label>
              </div>
            </div>

            {/* Search Box for Events */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
              <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">
                Search Events
              </h3>
              <div className="relative">
                <input
                  type="text"
                  value={eventSearchQuery}
                  onChange={(e) => setEventSearchQuery(e.target.value)}
                  placeholder="Search by event name, course, or description..."
                  className="w-full px-4 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {eventSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setEventSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 focus:outline-none"
                    aria-label="Clear search"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                )}
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 rounded">
                {error}
              </div>
            )}

            {eventsLoading ? (
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-8 text-center">
                <p className="text-gray-600 dark:text-gray-400">Loading events...</p>
              </div>
            ) : (() => {
              // Filter events based on archived status and search query
              const filteredEvents = events
                .filter((event) => {
                  // Filter by archived status
                  return showArchivedEvents ? event.is_archived : !event.is_archived
                })
                .filter((event) => {
                  // Filter by search query if provided
                  if (!eventSearchQuery.trim()) return true
                  const query = eventSearchQuery.toLowerCase().trim()
                  const eventName = (event.name || '').toLowerCase()
                  const courseName = (event.course?.name || '').toLowerCase()
                  const description = (event.description || '').toLowerCase()
                  return (
                    eventName.includes(query) ||
                    courseName.includes(query) ||
                    description.includes(query)
                  )
                })

              if (filteredEvents.length === 0) {
                return (
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-8 text-center">
                    <p className="text-gray-600 dark:text-gray-400 mb-4">
                      {eventSearchQuery.trim()
                        ? 'No events found matching your search.'
                        : 'No events found.'}
                    </p>
                    {!eventSearchQuery.trim() && (
                      <button
                        onClick={handleCreateEvent}
                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-md transition-colors"
                      >
                        Create Your First Event
                      </button>
                    )}
                  </div>
                )
              }

              return (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
                  {/* Mobile/Tablet Card Layout */}
                  <div className="lg:hidden space-y-4 p-4">
                    {filteredEvents.map((event) => (
                      <div
                        key={event.id}
                        className={`bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border ${event.is_archived
                          ? 'border-gray-300 dark:border-gray-600 opacity-60'
                          : 'border-gray-200 dark:border-gray-600'
                          }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                                  {event.name}
                                </h3>
                                {event.is_archived && (
                                  <span className="px-2 py-1 text-xs font-semibold bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded">
                                    Archived
                                  </span>
                                )}
                              </div>
                              {event.course && (
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                  Course: {event.course.name}
                                </p>
                              )}
                              <p className="text-lg font-bold text-blue-600 dark:text-blue-400 mt-1">
                                {formatCurrency(event.price)}
                              </p>
                              {event.description && (
                                <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                                  {event.description}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="pt-2 border-t border-gray-200 dark:border-gray-600 space-y-2">
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleEditEvent(event)}
                                className="flex-1 px-3 py-2 text-sm font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleArchiveEvent(event.id, event.is_archived)}
                                disabled={archivingEvents.has(event.id)}
                                className={`flex-1 px-3 py-2 text-sm font-medium rounded-md transition-colors ${event.is_archived
                                  ? 'bg-green-600 text-white hover:bg-green-700'
                                  : 'bg-yellow-600 text-white hover:bg-yellow-700'
                                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                              >
                                {archivingEvents.has(event.id)
                                  ? 'Processing...'
                                  : event.is_archived
                                    ? 'Unarchive'
                                    : 'Archive'}
                              </button>
                            </div>
                          </div>
                          <div className="pt-2 border-t border-gray-200 dark:border-gray-600 space-y-1">
                            <div className="flex justify-between items-center">
                              <span className="text-xs text-gray-500 dark:text-gray-400">Expiration:</span>
                              <span className="text-xs text-gray-900 dark:text-gray-100">
                                {formatDate(event.expiration_date)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table Layout */}
                  <div className="hidden lg:block overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                      <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Event Name
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Course
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Price
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Description
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Status
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Expiration
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {(() => {
                          // Filter events based on archived status and search query
                          const filteredEvents = events
                            .filter((event) => {
                              // Filter by archived status
                              return showArchivedEvents ? event.is_archived : !event.is_archived
                            })
                            .filter((event) => {
                              // Filter by search query if provided
                              if (!eventSearchQuery.trim()) return true
                              const query = eventSearchQuery.toLowerCase().trim()
                              const eventName = (event.name || '').toLowerCase()
                              const courseName = (event.course?.name || '').toLowerCase()
                              const description = (event.description || '').toLowerCase()
                              return (
                                eventName.includes(query) ||
                                courseName.includes(query) ||
                                description.includes(query)
                              )
                            })

                          return filteredEvents.map((event) => (
                            <tr
                              key={event.id}
                              className={`hover:bg-gray-50 dark:hover:bg-gray-700 ${event.is_archived ? 'opacity-60' : ''
                                }`}
                            >
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                                {event.name}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                                {event.course?.name || 'N/A'}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-blue-600 dark:text-blue-400">
                                {formatCurrency(event.price)}
                              </td>
                              <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100 max-w-xs truncate">
                                {event.description || 'N/A'}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm">
                                {event.is_archived ? (
                                  <span className="px-2 py-1 text-xs font-semibold bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded">
                                    Archived
                                  </span>
                                ) : (
                                  <span className="px-2 py-1 text-xs font-semibold bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded">
                                    Active
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                                {formatDate(event.expiration_date)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm">
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => handleEditEvent(event)}
                                    className="px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    onClick={() => handleArchiveEvent(event.id, event.is_archived)}
                                    disabled={archivingEvents.has(event.id)}
                                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${event.is_archived
                                      ? 'bg-green-600 text-white hover:bg-green-700'
                                      : 'bg-yellow-600 text-white hover:bg-yellow-700'
                                      } disabled:opacity-50 disabled:cursor-not-allowed`}
                                  >
                                    {archivingEvents.has(event.id)
                                      ? 'Processing...'
                                      : event.is_archived
                                        ? 'Unarchive'
                                        : 'Archive'}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        })()}
                      </tbody>
                    </table>
                  </div>
                </div>
              )
            })()}
          </div>
        )}

        {/* Courses View */}
        {activeView === 'courses' && (
          <div className="mt-4">
            <div className="flex justify-between items-center mb-4">
              <p className="text-gray-600 dark:text-gray-400">
                Manage courses.
              </p>
              <AddCourse onCourseAdded={loadCourses} />
            </div>

            {/* Search Box for Courses */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
              <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">
                Search Courses
              </h3>
              <div className="relative">
                <input
                  type="text"
                  value={courseSearchQuery}
                  onChange={(e) => setCourseSearchQuery(e.target.value)}
                  placeholder="Search by course name..."
                  className="w-full px-4 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {courseSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setCourseSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 focus:outline-none"
                    aria-label="Clear search"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                )}
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 rounded">
                {error}
              </div>
            )}

            {coursesLoading ? (
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-8 text-center">
                <p className="text-gray-600 dark:text-gray-400">Loading courses...</p>
              </div>
            ) : (() => {
              // Filter courses based on search query
              const filteredCourses = courses.filter((course) => {
                if (!courseSearchQuery.trim()) return true
                const query = courseSearchQuery.toLowerCase().trim()
                const courseName = (course.name || '').toLowerCase()
                return courseName.includes(query)
              })

              if (filteredCourses.length === 0) {
                return (
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-8 text-center">
                    <p className="text-gray-600 dark:text-gray-400 mb-4">
                      {courseSearchQuery.trim()
                        ? 'No courses found matching your search.'
                        : 'No courses found.'}
                    </p>
                    {!courseSearchQuery.trim() && (
                      <AddCourse onCourseAdded={loadCourses} />
                    )}
                  </div>
                )
              }

              return (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
                  {/* Mobile/Tablet Card Layout */}
                  <div className="lg:hidden space-y-4 p-4">
                    {filteredCourses.map((course) => (
                      <div
                        key={course.id}
                        className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600"
                      >
                        <div className="space-y-2">
                          {editingCourse?.id === course.id ? (
                            <div className="space-y-2">
                              <input
                                type="text"
                                value={editingCourseName}
                                onChange={(e) => setEditingCourseName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    handleSaveCourse()
                                  } else if (e.key === 'Escape') {
                                    setEditingCourse(null)
                                    setEditingCourseName('')
                                  }
                                }}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                autoFocus
                              />
                              <div className="flex gap-2">
                                <button
                                  onClick={handleSaveCourse}
                                  className="flex-1 px-3 py-2 text-sm font-medium bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                                >
                                  Save
                                </button>
                                <button
                                  onClick={() => {
                                    setEditingCourse(null)
                                    setEditingCourseName('')
                                  }}
                                  className="flex-1 px-3 py-2 text-sm font-medium bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-start justify-between">
                                <div className="flex-1 min-w-0">
                                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                                    {course.name}
                                  </h3>
                                </div>
                              </div>
                              <div className="pt-2 border-t border-gray-200 dark:border-gray-600 space-y-2">
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => handleEditCourse(course)}
                                    className="flex-1 px-3 py-2 text-sm font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    onClick={() => handleDeleteCourse(course.id)}
                                    disabled={deletingCourses.has(course.id)}
                                    className="flex-1 px-3 py-2 text-sm font-medium bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                  >
                                    {deletingCourses.has(course.id) ? 'Deleting...' : 'Delete'}
                                  </button>
                                </div>
                              </div>
                              <div className="pt-2 border-t border-gray-200 dark:border-gray-600 space-y-1">
                                <div className="flex justify-between items-center">
                                  <span className="text-xs text-gray-500 dark:text-gray-400">Created:</span>
                                  <span className="text-xs text-gray-900 dark:text-gray-100">
                                    {formatDate(course.created_at)}
                                  </span>
                                </div>
                                <div className="flex justify-between items-center">
                                  <span className="text-xs text-gray-500 dark:text-gray-400">Updated:</span>
                                  <span className="text-xs text-gray-900 dark:text-gray-100">
                                    {formatDate(course.updated_at)}
                                  </span>
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table Layout */}
                  <div className="hidden lg:block overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                      <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Course Name
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Created
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Updated
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {filteredCourses.map((course) => (
                          <tr key={course.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                              {editingCourse?.id === course.id ? (
                                <input
                                  type="text"
                                  value={editingCourseName}
                                  onChange={(e) => setEditingCourseName(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      handleSaveCourse()
                                    } else if (e.key === 'Escape') {
                                      setEditingCourse(null)
                                      setEditingCourseName('')
                                    }
                                  }}
                                  className="w-full px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  autoFocus
                                />
                              ) : (
                                course.name
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                              {formatDate(course.created_at)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                              {formatDate(course.updated_at)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                              {editingCourse?.id === course.id ? (
                                <div className="flex gap-2">
                                  <button
                                    onClick={handleSaveCourse}
                                    className="px-3 py-1.5 text-xs font-medium bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                                  >
                                    Save
                                  </button>
                                  <button
                                    onClick={() => {
                                      setEditingCourse(null)
                                      setEditingCourseName('')
                                    }}
                                    className="px-3 py-1.5 text-xs font-medium bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => handleEditCourse(course)}
                                    className="px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    onClick={() => handleDeleteCourse(course.id)}
                                    disabled={deletingCourses.has(course.id)}
                                    className="px-3 py-1.5 text-xs font-medium bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                  >
                                    {deletingCourses.has(course.id) ? 'Deleting...' : 'Delete'}
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )
            })()}
          </div>
        )}

        {/* Sales History View */}
        {activeView === 'sales' && (
          <div className="mt-4">
            <div className="flex justify-between items-center mb-4">
              <p className="text-gray-600 dark:text-gray-400">
                View all paid event registrations.
              </p>
            </div>

            {/* Search */}
            <div className="mb-6">
              <input
                type="text"
                value={salesSearchQuery}
                onChange={(e) => setSalesSearchQuery(e.target.value)}
                placeholder="Search by phone, name, email, course, or event..."
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 rounded">
                {error}
              </div>
            )}

            {salesLoading ? (
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-8 text-center">
                <p className="text-gray-600 dark:text-gray-400">Loading sales history...</p>
              </div>
            ) : salesHistory.length === 0 ? (
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-8 text-center">
                <p className="text-gray-600 dark:text-gray-400">No sales history found.</p>
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
                {/* Mobile/Tablet Card Layout */}
                <div className="lg:hidden space-y-4 p-4">
                  {salesHistory
                    .filter(sale => {
                      if (!salesSearchQuery) return true
                      const query = salesSearchQuery.toLowerCase()
                      const phone = sale.user_profile?.phone || ''
                      const email = sale.user_profile?.email || ''
                      const name = `${sale.user_profile?.first_name || ''} ${sale.user_profile?.last_name || ''} ${sale.user_profile?.nick_name || ''}`.toLowerCase()
                      const courseName = sale.course?.name?.toLowerCase() || ''
                      const eventName = sale.events?.name?.toLowerCase() || ''

                      return phone.includes(query) ||
                        email.toLowerCase().includes(query) ||
                        name.includes(query) ||
                        courseName.includes(query) ||
                        eventName.includes(query)
                    })
                    .map((sale) => (
                      <div
                        key={sale.id}
                        className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                                {sale.events?.name || 'Unknown Event'}
                              </h3>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                {sale.course?.name || 'Unknown Course'}
                              </p>
                              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                                {formatCurrency(sale.amount_paid)}
                              </p>
                            </div>
                          </div>
                          <div className="pt-2 border-t border-gray-200 dark:border-gray-600 space-y-1">
                            <div className="flex justify-between items-center">
                              <span className="text-xs text-gray-500 dark:text-gray-400">Date:</span>
                              <span className="text-xs text-gray-900 dark:text-gray-100">
                                {formatDate(sale.payment_date)}
                              </span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-xs text-gray-500 dark:text-gray-400">Customer:</span>
                              <span className="text-xs text-gray-900 dark:text-gray-100">
                                {getUserDisplayName(sale.user_profile || {})}
                              </span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-xs text-gray-500 dark:text-gray-400">Phone:</span>
                              <button
                                onClick={() => {
                                  if (sale.user_profile?.phone) {
                                    // Navigate to users tab and search for this phone number
                                    setActiveView('users')
                                    setSearchType('phone')
                                    setSearchQuery(sale.user_profile.phone)
                                    // We need to trigger the search, but state updates are async.
                                    // We'll handle this by passing state in navigation or using a separate effect
                                    // For now, let's just set the state and let the user click search or trigger it via effect
                                    // Actually, we can just call handleSearch if we extract the logic, but handleSearch uses state.
                                    // Let's use the location state hack to trigger it
                                    navigate('.', {
                                      state: {
                                        activeView: 'users',
                                        searchQuery: sale.user_profile.phone,
                                        searchType: 'phone',
                                        triggerSearch: true
                                      },
                                      replace: true
                                    })
                                  }
                                }}
                                className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                              >
                                {sale.user_profile?.phone || 'N/A'}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>

                {/* Desktop Table Layout */}
                <div className="hidden lg:block overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Date Paid
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Course Name
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Event Name
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Customer
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Phone Number
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Amount
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {salesHistory
                        .filter(sale => {
                          if (!salesSearchQuery) return true
                          const query = salesSearchQuery.toLowerCase()
                          const phone = sale.user_profile?.phone || ''
                          const email = sale.user_profile?.email || ''
                          const name = `${sale.user_profile?.first_name || ''} ${sale.user_profile?.last_name || ''} ${sale.user_profile?.nick_name || ''}`.toLowerCase()
                          const courseName = sale.course?.name?.toLowerCase() || ''
                          const eventName = sale.events?.name?.toLowerCase() || ''

                          return phone.includes(query) ||
                            email.toLowerCase().includes(query) ||
                            name.includes(query) ||
                            courseName.includes(query) ||
                            eventName.includes(query)
                        })
                        .map((sale) => (
                          <tr key={sale.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                              {formatDate(sale.payment_date)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                              {sale.course?.name || 'N/A'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                              {sale.events?.name || 'N/A'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                              {getUserDisplayName(sale.user_profile || {})}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                              <button
                                onClick={() => {
                                  if (sale.user_profile?.phone) {
                                    navigate('.', {
                                      state: {
                                        activeView: 'users',
                                        searchQuery: sale.user_profile.phone,
                                        searchType: 'phone',
                                        triggerSearch: true
                                      },
                                      replace: true
                                    })
                                  }
                                }}
                                className="text-blue-600 dark:text-blue-400 hover:underline"
                              >
                                {sale.user_profile?.phone || 'N/A'}
                              </button>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                              {formatCurrency(sale.amount_paid)}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tickets View */}
        {activeView === 'tickets' && (
          <div className="mt-4">
            <div className="flex justify-between items-center mb-4">
              <p className="text-gray-600 dark:text-gray-400">
                Manage open help tickets.
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 rounded">
                {error}
              </div>
            )}

            {ticketsLoading ? (
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-8 text-center">
                <p className="text-gray-600 dark:text-gray-400">Loading tickets...</p>
              </div>
            ) : tickets.length === 0 ? (
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-8 text-center">
                <p className="text-gray-600 dark:text-gray-400">No open tickets found.</p>
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
                {/* Mobile/Tablet Card Layout */}
                <div className="lg:hidden space-y-4 p-4">
                  {tickets.map((ticket) => (
                    <div
                      key={ticket.id}
                      className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                              {ticket.name || 'Anonymous'}
                            </h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {ticket.phone_number || 'No phone number'}
                            </p>
                            <p className="text-sm text-gray-900 dark:text-gray-100 mt-2 whitespace-pre-wrap">
                              {ticket.problem}
                            </p>
                          </div>
                        </div>
                        <div className="pt-2 border-t border-gray-200 dark:border-gray-600 space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="text-xs text-gray-500 dark:text-gray-400">Created:</span>
                            <span className="text-xs text-gray-900 dark:text-gray-100">
                              {formatDate(ticket.created_at)}
                            </span>
                          </div>
                        </div>
                        <div className="pt-2 border-t border-gray-200 dark:border-gray-600">
                          <button
                            onClick={() => handleResolveTicket(ticket.id)}
                            disabled={resolvingTickets.has(ticket.id)}
                            className="w-full px-3 py-2 text-sm font-medium bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {resolvingTickets.has(ticket.id) ? 'Resolving...' : 'Resolve'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table Layout */}
                <div className="hidden lg:block overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Name
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Phone
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider w-1/2">
                          Problem
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Created
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {tickets.map((ticket) => (
                        <tr key={ticket.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                            {ticket.name || 'Anonymous'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                            {ticket.phone_number || 'N/A'}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100 whitespace-pre-wrap">
                            {ticket.problem}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                            {formatDate(ticket.created_at)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            <button
                              onClick={() => handleResolveTicket(ticket.id)}
                              disabled={resolvingTickets.has(ticket.id)}
                              className="px-3 py-1.5 text-xs font-medium bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {resolvingTickets.has(ticket.id) ? 'Resolving...' : 'Resolve'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Refunds View */}
        {activeView === 'refunds' && (
          <div className="mt-4">
            <div className="flex justify-between items-center mb-4">
              <p className="text-gray-600 dark:text-gray-400">
                Manage refund requests.
              </p>
            </div>

            {/* Filter Submenu */}
            <div className="mb-4 flex gap-4 border-b border-gray-200 dark:border-gray-700">
              <button
                onClick={() => setRefundStatusFilter('pending')}
                className={`pb-2 px-1 font-medium transition-colors border-b-2 ${refundStatusFilter === 'pending'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                  }`}
              >
                Pending
              </button>
              <button
                onClick={() => setRefundStatusFilter('refunded')}
                className={`pb-2 px-1 font-medium transition-colors border-b-2 ${refundStatusFilter === 'refunded'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                  }`}
              >
                Refunded
              </button>
              <button
                onClick={() => setRefundStatusFilter('rejected')}
                className={`pb-2 px-1 font-medium transition-colors border-b-2 ${refundStatusFilter === 'rejected'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                  }`}
              >
                Rejected
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 rounded">
                {error}
              </div>
            )}

            {refundsLoading ? (
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-8 text-center">
                <p className="text-gray-600 dark:text-gray-400">Loading refund requests...</p>
              </div>
            ) : refunds.length === 0 ? (
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-8 text-center">
                <p className="text-gray-600 dark:text-gray-400">No refund requests found.</p>
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
                {/* Mobile/Tablet Card Layout */}
                <div className="lg:hidden space-y-4 p-4">
                  {refunds.map((refund) => (
                    <div
                      key={refund.id}
                      className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                              {refund.event_name}
                            </h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {refund.course_name}
                            </p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {formatCurrency(refund.amount)}
                            </p>
                            <p className="text-sm text-gray-900 dark:text-gray-100 mt-2">
                              Reason: {refund.reason}
                            </p>
                            <div className="mt-2">
                              <span className={`px-2 py-1 text-xs font-semibold rounded-full ${refund.status === 'refunded' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                                refund.status === 'rejected' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                                  'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                                }`}>
                                {refund.status.charAt(0).toUpperCase() + refund.status.slice(1)}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="pt-2 border-t border-gray-200 dark:border-gray-600 space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="text-xs text-gray-500 dark:text-gray-400">Date:</span>
                            <span className="text-xs text-gray-900 dark:text-gray-100">
                              {formatDate(refund.created_at)}
                            </span>
                          </div>
                        </div>
                        {refund.status === 'pending' && (
                          <div className="pt-2 border-t border-gray-200 dark:border-gray-600 flex gap-2">
                            <button
                              onClick={() => handleUpdateRefundStatus(refund.id, 'refunded')}
                              disabled={updatingRefunds.has(refund.id)}
                              className="flex-1 px-3 py-2 text-sm font-medium bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              Refund
                            </button>
                            <button
                              onClick={() => handleUpdateRefundStatus(refund.id, 'rejected')}
                              disabled={updatingRefunds.has(refund.id)}
                              className="flex-1 px-3 py-2 text-sm font-medium bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table Layout */}
                <div className="hidden lg:block overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Date
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Event / Course
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Amount
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Reason
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {refunds.map((refund) => (
                        <tr key={refund.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                            {formatDate(refund.created_at)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                            <div>{refund.event_name}</div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">{refund.course_name}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                            {formatCurrency(refund.amount)}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100 whitespace-pre-wrap max-w-xs truncate" title={refund.reason}>
                            {refund.reason}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${refund.status === 'refunded' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                              refund.status === 'rejected' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                                'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                              }`}>
                              {refund.status.charAt(0).toUpperCase() + refund.status.slice(1)}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            {refund.status === 'pending' && (
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleUpdateRefundStatus(refund.id, 'refunded')}
                                  disabled={updatingRefunds.has(refund.id)}
                                  className="px-3 py-1.5 text-xs font-medium bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  Refund
                                </button>
                                <button
                                  onClick={() => handleUpdateRefundStatus(refund.id, 'rejected')}
                                  disabled={updatingRefunds.has(refund.id)}
                                  className="px-3 py-1.5 text-xs font-medium bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  Reject
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Image Modal */}
        {selectedImage && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-75 p-4"
            onClick={() => setSelectedImage(null)}
          >
            <div className="relative max-w-4xl max-h-full">
              <button
                className="absolute top-4 right-4 text-white hover:text-gray-300 text-4xl font-bold z-10 bg-black bg-opacity-50 rounded-full w-10 h-10 flex items-center justify-center"
                onClick={() => setSelectedImage(null)}
                aria-label="Close modal"
              >
                ×
              </button>
              <img
                src={selectedImage}
                alt="Profile"
                className="max-w-full max-h-[90vh] rounded-lg shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
