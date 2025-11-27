/**
 * Generates an optimized URL for Supabase Storage images.
 * Replaces /object/public/ with /render/image/public/ to enable transformations.
 * 
 * @param {string} url - The original image URL
 * @param {number} width - Target width
 * @param {number} height - Target height
 * @returns {string} - The optimized URL or original URL if not a Supabase storage URL
 */
export const getOptimizedImageUrl = (url, width = 200, height = 200) => {
    if (!url) return ''

    // Check if it's a Supabase Storage URL
    if (url.includes('/storage/v1/object/public/')) {
        // Replace /object/ with /render/image/ to enable dynamic resizing
        const optimizedUrl = url.replace(
            '/storage/v1/object/public/',
            '/storage/v1/render/image/public/'
        )

        return `${optimizedUrl}?width=${width}&height=${height}&resize=cover&quality=60`
    }

    return url
}
