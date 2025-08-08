# Whispr

A privacy-focused iOS/Android messaging application built with React Native and Firebase.

## Overview

Whispr is designed to encourage emotional clarity and intentional communication by tracking and notifying users of unsent or unseen messages. The app features dual-mode visibility (anonymous/visible) with real-time encrypted draft synchronization.

## Features

- **Privacy-Focused Messaging**: Send and receive messages with optional encryption
- **Dual-Mode Visibility**: Switch between anonymous and visible modes
- **Real-Time Draft Sync**: Drafts are synchronized across devices via Firebase
- **Message Status Tracking**: Track when messages are sent, delivered, and seen
- **Intuitive UI**: Clean, modern interface designed for a seamless user experience

## Technical Stack

- **Frontend**: React Native with TypeScript
- **Backend**: Firebase (Authentication, Firestore)
- **Storage**: Encrypted local storage for sensitive data
- **Navigation**: React Navigation for seamless screen transitions
- **UI Components**: Custom components with React Native core elements

## Project Structure

```
src/
├── assets/         # Images, fonts, and other static assets
├── components/     # Reusable UI components
├── contexts/       # React Context providers
│   ├── AuthContext.tsx    # Authentication state management
│   └── MessageContext.tsx # Message and draft management
├── hooks/          # Custom React hooks
├── navigation/     # Navigation configuration
│   └── AppNavigator.tsx   # Main navigation structure
├── screens/        # Application screens
│   ├── auth/       # Authentication screens
│   ├── details/    # Detail view screens
│   └── main/       # Main app screens
├── services/       # API and service integrations
│   └── firebase.ts # Firebase configuration
└── utils/          # Utility functions and helpers
```

## Getting Started

### Prerequisites

- Node.js (v14 or later)
- npm or yarn
- React Native CLI
- iOS development environment (Xcode) for iOS builds
- Android development environment (Android Studio) for Android builds

### Installation

1. Clone the repository:
   ```
   git clone https://github.com/yourusername/whispr.git
   cd whispr
   ```

2. Install dependencies:
   ```
   npm install
   # or
   yarn install
   ```

3. Configure Firebase:
   - Create a Firebase project at [Firebase Console](https://console.firebase.google.com/)
   - Add iOS and Android apps to your Firebase project
   - Download the configuration files and place them in the appropriate locations
   - Update the Firebase configuration in `src/services/firebase.ts`

4. Run the application:
   ```
   # For iOS
   npx react-native run-ios

   # For Android
   npx react-native run-android
   ```

## Firebase Setup

1. Create a new Firebase project
2. Enable Authentication (Email/Password)
3. Create a Firestore database with the following collections:
   - `users`: User profiles
   - `messages`: Message data
   - `drafts`: Draft message data
4. Set up security rules for your Firestore database

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- React Native community for the excellent framework
- Firebase for the backend infrastructure
