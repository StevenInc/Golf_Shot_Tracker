import { useState } from 'react'
import { supabase } from '../lib/supabase'

export const AddCourse = ({ onCourseAdded }) => {
    const [isOpen, setIsOpen] = useState(false)
    const [courseName, setCourseName] = useState('')
    const [address, setAddress] = useState('')
    const [contactName, setContactName] = useState('')
    const [type, setType] = useState('')
    const [isActive, setIsActive] = useState(true)
    const [isLoading, setIsLoading] = useState(false)
    const [errors, setErrors] = useState({})
    const [generalError, setGeneralError] = useState(null)

    const validateForm = () => {
        const newErrors = {}
        if (!courseName.trim()) newErrors.courseName = 'Course name is required'
        if (!address.trim()) newErrors.address = 'Address is required'
        if (!contactName.trim()) newErrors.contactName = 'Contact name is required'
        if (!type) newErrors.type = 'Course type is required'

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleCreateCourse = async () => {
        if (!validateForm()) {
            return
        }

        setIsLoading(true)
        setGeneralError(null)

        try {
            const { error: insertError } = await supabase
                .from('course')
                .insert({
                    name: courseName.trim(),
                    address: address.trim(),
                    contact_name: contactName.trim(),
                    type: type,
                    is_active: isActive,
                    updated_at: new Date().toISOString()
                })

            if (insertError) {
                if (insertError.code === '23505') { // Unique violation
                    throw new Error('Course name already exists')
                }
                throw insertError
            }

            // Notify parent to reload courses
            if (onCourseAdded) {
                await onCourseAdded()
            }

            // Close modal and reset form
            setIsOpen(false)
            setCourseName('')
            setAddress('')
            setContactName('')
            setType('')
            setIsActive(true)
        } catch (err) {
            console.error('Error creating course:', err)
            setGeneralError(err.message)
        } finally {
            setIsLoading(false)
        }
    }

    const resetForm = () => {
        setIsOpen(false)
        setCourseName('')
        setAddress('')
        setContactName('')
        setType('')
        setIsActive(true)
        setErrors({})
        setGeneralError(null)
    }

    return (
        <>
            <button
                onClick={() => setIsOpen(true)}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-md transition-colors"
            >
                Create New Course
            </button>

            {isOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4"
                    onClick={() => {
                        if (!isLoading) {
                            resetForm()
                        }
                    }}
                >
                    <div
                        className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">
                            Add New Course
                        </h3>

                        {generalError && (
                            <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 rounded">
                                {generalError}
                            </div>
                        )}

                        <div className="space-y-4">
                            <div>
                                <label htmlFor="new-course-name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Course Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    id="new-course-name"
                                    value={courseName}
                                    onChange={(e) => setCourseName(e.target.value)}
                                    maxLength={75}
                                    disabled={isLoading}
                                    className={`w-full px-3 py-2 border ${errors.courseName ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'} rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50`}
                                    placeholder="Enter course name"
                                />
                                {errors.courseName && <p className="text-red-500 text-xs mt-1">{errors.courseName}</p>}
                                <p className="text-xs text-gray-500 mt-1 text-right">{courseName.length}/75</p>
                            </div>

                            <div>
                                <label htmlFor="course-address" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Full Address <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    id="course-address"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    disabled={isLoading}
                                    rows={3}
                                    className={`w-full px-3 py-2 border ${errors.address ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'} rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50`}
                                    placeholder="Street, City, State, Zip, Country"
                                />
                                {errors.address && <p className="text-red-500 text-xs mt-1">{errors.address}</p>}
                            </div>

                            <div>
                                <label htmlFor="contact-name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Contact Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    id="contact-name"
                                    value={contactName}
                                    onChange={(e) => setContactName(e.target.value)}
                                    maxLength={50}
                                    disabled={isLoading}
                                    className={`w-full px-3 py-2 border ${errors.contactName ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'} rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50`}
                                    placeholder="First Last"
                                />
                                {errors.contactName && <p className="text-red-500 text-xs mt-1">{errors.contactName}</p>}
                                <p className="text-xs text-gray-500 mt-1 text-right">{contactName.length}/50</p>
                            </div>

                            <div>
                                <label htmlFor="course-type" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Type <span className="text-red-500">*</span>
                                </label>
                                <select
                                    id="course-type"
                                    value={type}
                                    onChange={(e) => setType(e.target.value)}
                                    disabled={isLoading}
                                    className={`w-full px-3 py-2 border ${errors.type ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'} rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50`}
                                >
                                    <option value="">Select Type</option>
                                    <option value="Miniature">Miniature</option>
                                    <option value="Traditional">Traditional</option>
                                    <option value="Both">Both</option>
                                </select>
                                {errors.type && <p className="text-red-500 text-xs mt-1">{errors.type}</p>}
                            </div>

                            <div>
                                <label htmlFor="course-status" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Status
                                </label>
                                <select
                                    id="course-status"
                                    value={isActive.toString()}
                                    onChange={(e) => setIsActive(e.target.value === 'true')}
                                    disabled={isLoading}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                                >
                                    <option value="true">Active</option>
                                    <option value="false">InActive</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex gap-4 mt-6">
                            <button
                                type="button"
                                onClick={resetForm}
                                disabled={isLoading}
                                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleCreateCourse}
                                disabled={isLoading}
                                className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isLoading ? 'Creating...' : 'Create Course'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}
