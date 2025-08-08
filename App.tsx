import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/contexts/AuthContext';
import { MessageProvider } from './src/contexts/MessageContext';
import AppNavigator from './src/navigation/AppNavigator';

const App = () => {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <MessageProvider>
          <AppNavigator />
        </MessageProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
};

export default App;
