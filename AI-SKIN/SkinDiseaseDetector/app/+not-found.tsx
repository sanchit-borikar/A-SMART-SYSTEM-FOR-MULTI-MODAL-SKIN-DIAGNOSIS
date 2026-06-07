/**
 * Root Layout Component
 * Manages navigation stack and global providers
 */

import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#07070a' },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="disclaimer" />
        <Stack.Screen name="signup" />
        <Stack.Screen name="dashboard" />
        <Stack.Screen name="assessment" />
        <Stack.Screen name="results" />
        <Stack.Screen name="profile" />
      </Stack>
    </SafeAreaProvider>
  );
}
