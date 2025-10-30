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
 * - Automatically adds +1 (US/Canada country code) if no country code is provided
 * - Validates the format
 */
export const formatPhoneNumber = (phone) => {
  if (!phone) return ''

  // Clean the phone number (keeps digits and +)
  let cleaned = cleanPhoneNumber(phone)

  // Remove leading zeros that might be after country code
  cleaned = cleaned.replace(/^\+0+/, '+')

  // Check if it starts with +
  const hasPlus = cleaned.startsWith('+')

  if (!hasPlus) {
    // No country code - check what kind of number this is
    const digitsOnly = cleaned.replace(/\+/g, '')
    if (digitsOnly.length === 0) {
      return ''
    }
    // 11 digits starting with 1: likely US number with country code but missing +
    if (digitsOnly.length === 11 && digitsOnly.startsWith('1')) {
      return '+' + digitsOnly
    }
    // 10 digits starting with 2-9: US number without country code - add +1
    if (digitsOnly.length === 10 && /^[2-9]/.test(digitsOnly)) {
      return '+1' + digitsOnly
    }
    // Any other digits: assume US and add +1
    if (digitsOnly.length > 0) {
      return '+1' + digitsOnly
    }
    return ''
  }

  // It has a +, check if it looks like it might be missing country code
  const afterPlus = cleaned.substring(1)

  // If it's exactly 10 digits after the + and starts with 2-9, it's likely a US number missing the country code
  if (afterPlus.length === 10 && /^[2-9]/.test(afterPlus)) {
    return '+1' + afterPlus
  }

  // Remove any extra + signs and ensure single +
  let result = cleaned.replace(/\+/g, '')
  result = '+' + result

  return result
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
