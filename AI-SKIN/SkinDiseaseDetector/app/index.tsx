/**
 * Index/Splash Screen
 * Entry point of the app - checks authentication state with Supabase
 */

import { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../contexts/AuthContext';

export default function IndexScreen() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading) {
      checkFirstLaunch();
    }
  }, [loading, user]);

  const checkFirstLaunch = async () => {
    try {
      // Check if user has seen disclaimer
      const hasSeenDisclaimer = await AsyncStorage.getItem('hasSeenDisclaimer');

      setTimeout(() => {
        if (!hasSeenDisclaimer) {
          router.replace('/disclaimer');
        } else if (!user) {
          router.replace('/signin');
        } else {
          router.replace('/dashboard');
        }
      }, 2000); // 2 second splash screen
    } catch (error) {
      console.error('Error checking first launch:', error);
      router.replace('/disclaimer');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>🩺</Text>
      <Text style={styles.title}>Skin Disease Detector</Text>
      <Text style={styles.subtitle}>AI-Powered Skin Analysis</Text>
      <ActivityIndicator size="large" color="#06b6d4" style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#07070a',
    padding: 20,
  },
  emoji: {
    fontSize: 80,
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#06b6d4',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#9aa0a6',
    textAlign: 'center',
  },
  loader: {
    marginTop: 40,
  },
});
