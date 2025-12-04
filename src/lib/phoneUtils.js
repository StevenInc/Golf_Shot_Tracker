/**
 * Formats and validates phone numbers
 * Format: [country code][number] (e.g., 13123750611)
 * Note: Database stores numbers without the leading +
 */

/**
 * Cleans a phone number by removing all non-digit characters
 */
export const cleanPhoneNumber = (phone) => {
  if (!phone) return ''
  // Remove all characters except digits
  return phone.replace(/\D/g, '')
}

/**
 * Validates if a phone number looks like a valid format
 * Expects 11-15 digits (country code + number)
 */
export const isValidPhoneFormat = (phone) => {
  if (!phone) return false

  // Remove all non-digit characters
  const cleaned = cleanPhoneNumber(phone)

  // Check length: 11-15 digits
  // US number with code is 11 digits (1 + 10 digits)
  return cleaned.length >= 11 && cleaned.length <= 15
}

/**
 * Formats phone number
 * - Removes all non-digit characters
 * - Automatically adds 1 (US/Canada country code) if no country code is provided (10 digits)
 * - Returns string of digits only
 */
export const formatPhoneNumber = (phone) => {
  if (!phone) return ''

  // Clean the phone number (keep only digits)
  let cleaned = cleanPhoneNumber(phone)

  // If 10 digits, assume US and add 1
  if (cleaned.length === 10) {
    return '1' + cleaned
  }

  // If 11 digits and starts with 1, return as is
  if (cleaned.length === 11 && cleaned.startsWith('1')) {
    return cleaned
  }

  // For other lengths, just return the cleaned digits
  // This assumes the user entered the country code if it's not a standard 10-digit US number
  return cleaned
}

/**
 * Validates phone number and returns an error message if invalid
 */
export const validatePhoneNumber = (phone) => {
  if (!phone || !phone.trim()) {
    return 'Phone number is required'
  }

  const cleaned = cleanPhoneNumber(phone)
  if (cleaned.length === 0) {
    return 'Phone number is required'
  }

  // If it's 10 digits, we'll add the 1 automatically, so that's valid
  if (cleaned.length === 10) {
    return null
  }

  if (!isValidPhoneFormat(cleaned)) {
    return 'Invalid phone number format. Please enter a valid number with country code if outside US.'
  }

  return null // Valid
}

/**
 * Formats phone number for display (visual formatting only)
 * - US numbers: (555) 123-4567
 * - Returns formatted string for display
 * - Does NOT save this format to database
 */
export const formatPhoneForDisplay = (phone) => {
  if (!phone) return ''

  // Clean the phone number (keep only digits)
  const cleaned = cleanPhoneNumber(phone)

  // Handle US numbers (10 or 11 digits starting with 1)
  if (cleaned.length === 10) {
    // Format as (555) 123-4567
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`
  }

  if (cleaned.length === 11 && cleaned.startsWith('1')) {
    // Format as (555) 123-4567 (skip the leading 1)
    return `(${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`
  }

  // For other formats, just return the cleaned digits
  return cleaned
}

/**
 * Examples of valid formats:
 * 12345678901 (US)
 * 441234567890 (UK)
 * 61412345678 (Australia)
 */
