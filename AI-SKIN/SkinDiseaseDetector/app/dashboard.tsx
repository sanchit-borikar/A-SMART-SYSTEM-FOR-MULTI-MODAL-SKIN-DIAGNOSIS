/**
 * Dashboard Screen
 * Main hub with navigation cards - now using Supabase authentication
 */

import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';

export default function DashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [userName, setUserName] = useState('');

  useEffect(() => {
    loadUserName();
  }, [user]);

  const loadUserName = async () => {
    try {
      const name = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User';
      setUserName(name);
    } catch (error) {
      console.error('Error loading user name:', error);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.greeting}>Hello, {userName}! 👋</Text>
          <Text style={styles.subtitle}>How can we help you today?</Text>
        </View>

        {/* Main Actions */}
        <Pressable
          style={[styles.card, styles.primaryCard]}
          onPress={() => router.push('/assessment')}
        >
          <Text style={styles.cardEmoji}>🔬</Text>
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>Start Diagnosis</Text>
            <Text style={styles.cardDescription}>
              Upload or capture a photo of your skin condition for AI analysis
            </Text>
          </View>
          <Text style={styles.arrow}>→</Text>
        </Pressable>

        <View style={styles.row}>
          <Pressable
            style={[styles.card, styles.smallCard]}
            onPress={() => router.push('/history')}
          >
            <Text style={styles.cardEmoji}>📋</Text>
            <Text style={styles.smallCardTitle}>History</Text>
            <Text style={styles.smallCardDescription}>
              View past assessments
            </Text>
          </Pressable>

          <Pressable
            style={[styles.card, styles.smallCard]}
            onPress={() => router.push('/profile')}
          >
            <Text style={styles.cardEmoji}>👤</Text>
            <Text style={styles.smallCardTitle}>Your Profile</Text>
            <Text style={styles.smallCardDescription}>
              View and edit your information
            </Text>
          </Pressable>
        </View>

        <View style={styles.row}>
          <Pressable
            style={[styles.card, styles.smallCard]}
            onPress={() => router.push('/assistant')}
          >
            <Text style={styles.cardEmoji}>💬</Text>
            <Text style={styles.smallCardTitle}>Health Assistant</Text>
            <Text style={styles.smallCardDescription}>
              AI-powered chatbot
            </Text>
          </Pressable>

          <Pressable
            style={[styles.card, styles.smallCard, styles.disabledCard]}
            onPress={() => {}}
          >
            <Text style={styles.cardEmoji}>🔔</Text>
            <Text style={styles.smallCardTitle}>Reminders</Text>
            <Text style={styles.smallCardDescription}>
              Coming soon
            </Text>
          </Pressable>
        </View>

        {/* Info Cards */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>📊 How It Works</Text>
          <Text style={styles.infoText}>
            1. Answer a few questions about your symptoms{'\n'}
            2. Take or upload a photo of the affected area{'\n'}
            3. Our AI analyzes the image in seconds{'\n'}
            4. Receive results and care recommendations{'\n'}
            5. Get a detailed report via email
          </Text>
        </View>

        <View style={styles.disclaimerCard}>
          <Text style={styles.disclaimerText}>
            ⚕️ Remember: This app provides suggestions, not medical diagnoses. Always consult a healthcare professional.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#07070a',
  },
  scrollContent: {
    padding: 20,
  },
  header: {
    marginBottom: 30,
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#9aa0a6',
  },
  card: {
    backgroundColor: '#08323a',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#0d4d5e',
  },
  primaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#06b6d4',
    borderColor: '#06b6d4',
  },
  cardEmoji: {
    fontSize: 40,
    marginRight: 16,
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#07070a',
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 14,
    color: '#0a4552',
  },
  arrow: {
    fontSize: 24,
    color: '#07070a',
    fontWeight: 'bold',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
  },
  smallCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 24,
  },
  smallCardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#06b6d4',
    marginTop: 12,
    marginBottom: 4,
    textAlign: 'center',
  },
  smallCardDescription: {
    fontSize: 12,
    color: '#9aa0a6',
    textAlign: 'center',
  },
  disabledCard: {
    opacity: 0.6,
  },
  infoCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 20,
    marginTop: 20,
    marginBottom: 16,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#06b6d4',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#9aa0a6',
    lineHeight: 22,
  },
  disclaimerCard: {
    backgroundColor: '#2a1a1a',
    borderRadius: 8,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#ff6b6b',
  },
  disclaimerText: {
    fontSize: 13,
    color: '#ffcccc',
    lineHeight: 20,
  },
});
