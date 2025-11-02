# Homepage Images

This directory contains the homepage rotating images that are imported directly in the Home component.

## Benefits of Importing Images:
- **Vite Optimization**: Images are processed and optimized during the build
- **Automatic Hashing**: Vite adds content hashes to filenames for cache busting
- **Build-time Validation**: Missing images cause build errors instead of runtime errors
- **Better Performance**: Optimized images are included in the bundle with proper caching

## Current Images:
1. **golfer-tee-off.webp** - Image of a golfer teeing off
2. **golfer-putting.webp** - Image of a golfer putting a ball

## Adding New Images:
1. Place the image file in this directory
2. Import it in `src/components/Home.jsx`
3. Add it to the `images` array

## Image Requirements:
- Recommended dimensions: 1920x1080px or similar landscape aspect ratio
- Format: WebP (preferred for better compression) or JPG/PNG
- File size: Keep under 500KB for optimal loading performance
