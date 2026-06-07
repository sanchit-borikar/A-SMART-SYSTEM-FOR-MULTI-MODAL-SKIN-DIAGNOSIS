/**
 * Root Layout Component
 * Manages navigation stack and global providers for Skin Disease Detector App
 */

import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../contexts/AuthContext';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: '#07070a' },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="disclaimer" />
          <Stack.Screen name="signin" />
          <Stack.Screen name="signup" />
          <Stack.Screen name="forgot-password" />
          <Stack.Screen name="dashboard" />
          <Stack.Screen name="assessment" />
          <Stack.Screen name="results" />
          <Stack.Screen name="history" />
          <Stack.Screen name="profile" />
        </Stack>
        <StatusBar style="light" />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
