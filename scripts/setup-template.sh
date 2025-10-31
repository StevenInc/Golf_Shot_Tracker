#!/bin/bash

# Template Setup Script
# This script helps set up a new project from this template

set -e

echo "🚀 Project Template Setup"
echo "========================"
echo ""

# Get project name
read -p "Enter your project name (e.g., MyAwesomeApp): " PROJECT_NAME
if [ -z "$PROJECT_NAME" ]; then
    echo "❌ Project name cannot be empty"
    exit 1
fi

# Convert to various formats
PROJECT_NAME_LOWER=$(echo "$PROJECT_NAME" | tr '[:upper:]' '[:lower:]')
PROJECT_NAME_KEBAB=$(echo "$PROJECT_NAME_LOWER" | sed 's/ /-/g')
PROJECT_NAME_CAMEL=$(echo "$PROJECT_NAME" | sed 's/^./\l&/' | sed 's/ \([a-z]\)/\U\1/g' | sed 's/ //g')

echo ""
echo "📝 Updating files with project name: $PROJECT_NAME"
echo ""

# Files to update
FILES=(
    "package.json"
    "index.html"
    "public/manifest.webmanifest"
)

# Update package.json
if [ -f "package.json" ]; then
    echo "  ✓ Updating package.json"
    sed -i.bak "s/\"name\": \"site\"/\"name\": \"$PROJECT_NAME_KEBAB\"/" package.json
    rm -f package.json.bak
fi

# Update index.html
if [ -f "index.html" ]; then
    echo "  ✓ Updating index.html"
    sed -i.bak "s/<title>NMYSG<\/title>/<title>$PROJECT_NAME<\/title>/" index.html
    sed -i.bak "s/NMYSG PWA Application/$PROJECT_NAME PWA Application/" index.html
    sed -i.bak "s/apple-mobile-web-app-title\" content=\"NMYSG\"/apple-mobile-web-app-title\" content=\"$PROJECT_NAME\"/" index.html
    rm -f index.html.bak
fi

# Update manifest.webmanifest
if [ -f "public/manifest.webmanifest" ]; then
    echo "  ✓ Updating manifest.webmanifest"
    sed -i.bak "s/NMYSG App/$PROJECT_NAME App/" public/manifest.webmanifest
    sed -i.bak "s/\"short_name\": \"NMYSG\"/\"short_name\": \"$PROJECT_NAME\"/" public/manifest.webmanifest
    sed -i.bak "s/NMYSG PWA Application/$PROJECT_NAME PWA Application/" public/manifest.webmanifest
    rm -f public/manifest.webmanifest.bak
fi

# Update React components (NMYSG occurrences)
echo "  ✓ Updating React components"
if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS
    find src -type f \( -name "*.js" -o -name "*.jsx" \) \
        -exec sed -i '' "s/NMYSG/$PROJECT_NAME/g" {} + 2>/dev/null || true
else
    # Linux
    find src -type f \( -name "*.js" -o -name "*.jsx" \) \
        -exec sed -i "s/NMYSG/$PROJECT_NAME/g" {} + 2>/dev/null || true
fi

# Create .env from example if it doesn't exist
if [ ! -f ".env" ] && [ -f ".env.example" ]; then
    echo ""
    echo "📋 Creating .env file from template"
    cp .env.example .env
    echo "  ✓ Created .env file - please update with your credentials"
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "📋 Next steps:"
echo "  1. Update .env file with your Supabase and Resend credentials"
echo "  2. Update email addresses in api/forgot-password.js"
echo "  3. Run 'npm install' to ensure dependencies are installed"
echo "  4. Set up your Supabase project and run migrations"
echo "  5. Test the application with 'npm run dev'"
echo ""
echo "For detailed instructions, see TEMPLATE_SETUP.md"
