/**
 * Formats and validates phone numbers to E.164 format required by Twilio/Supabase
 * E.164 format: +[country code][number] (e.g., +12345678901)
 */

/**
 * Cleans a phone number by removing all non-digit characters except +
 */
export const cleanPhoneNumber = (phone) => {
  if (!phone) return ''
  // Remove all characters except digits and +
  return phone.replace(/[^\d+]/g, '')
}

/**
 * Validates if a phone number looks like a valid E.164 format
 * E.164: Starts with +, followed by 1-3 digit country code, then 7-15 digits
 */
export const isValidPhoneFormat = (phone) => {
  if (!phone) return false

  // Remove all non-digit characters except +
  const cleaned = cleanPhoneNumber(phone)

  // E.164 format: +[country code][subscriber number]
  // Total length: 8-15 digits after the +, minimum is +1XXXXXXXXXX (12 chars)
  const e164Regex = /^\+[1-9]\d{7,14}$/

  return e164Regex.test(cleaned)
}

/**
 * Formats phone number to E.164 format
 * - Ensures it starts with +
 * - Removes all non-digit characters
 * - Validates the format
 */
export const formatPhoneNumber = (phone) => {
  if (!phone) return ''

  // Clean the phone number
  let cleaned = cleanPhoneNumber(phone)

  // Remove leading zeros that might be after country code
  cleaned = cleaned.replace(/^\+0+/, '+')

  // If it doesn't start with +, add it
  if (!cleaned.startsWith('+')) {
    cleaned = '+' + cleaned
  }

  // Remove any extra + signs
  cleaned = cleaned.replace(/\+/g, '')
  cleaned = '+' + cleaned

  // Additional validation: if it looks like it starts with country code but no +
  // For US numbers that might just be 1234567890, we'll assume +1
  if (cleaned.length >= 10 && cleaned.startsWith('+1') === false && /^\+[2-9]/.test(cleaned) === false) {
    // Might be a US number without country code, but we'll let the user specify
    // For now, just return the cleaned version
  }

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

  // Check if it has at least a country code indicator
  if (!cleaned.includes('+') && cleaned.length < 10) {
    return 'Please include country code (e.g., +1 for US/Canada)'
  }

  const formatted = formatPhoneNumber(phone)

  if (!isValidPhoneFormat(formatted)) {
    return 'Invalid phone number format. Use E.164 format: +[country code][number] (e.g., +12345678901)'
  }

  return null // Valid
}

/**
 * Examples of valid formats:
 * +12345678901 (US)
 * +441234567890 (UK)
 * +61412345678 (Australia)
 */
