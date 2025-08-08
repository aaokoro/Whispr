#!/bin/bash

# Make script exit when a command fails
set -e

echo "Setting up Whispr project..."

# Install dependencies
echo "Installing dependencies..."
npm install

# Install iOS dependencies (if on macOS)
if [[ "$OSTYPE" == "darwin"* ]]; then
  echo "Installing iOS dependencies..."
  cd ios
  pod install
  cd ..
fi

# Create necessary directories if they don't exist
echo "Creating project structure..."
mkdir -p src/{components,screens,services,utils,navigation,assets,hooks,contexts}
mkdir -p src/screens/{auth,main,details}

echo "Setup complete! You can now run the app with:"
echo "  - iOS: npm run ios"
echo "  - Android: npm run android"
echo ""
echo "Don't forget to configure your Firebase settings in src/services/firebase.ts"
