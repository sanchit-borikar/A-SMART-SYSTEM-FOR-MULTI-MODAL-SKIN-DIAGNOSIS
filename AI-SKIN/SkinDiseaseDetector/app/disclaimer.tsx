/**
 * Medical Disclaimer Screen
 * Shown on first app launch
 */

import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function DisclaimerScreen() {
  const router = useRouter();

  const handleAccept = async () => {
    try {
      await AsyncStorage.setItem('hasSeenDisclaimer', 'true');
      router.replace('/signin');
    } catch (error) {
      console.error('Error saving disclaimer status:', error);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.emoji}>⚠️</Text>
        <Text style={styles.title}>Medical Disclaimer</Text>
        
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Important Information</Text>
          <Text style={styles.text}>
            This app provides <Text style={styles.highlight}>preliminary suggestions</Text> based on artificial intelligence analysis.
          </Text>
          <Text style={styles.text}>
            The results are <Text style={styles.highlight}>NOT medical diagnoses</Text> and should not be used as a substitute for professional medical advice, diagnosis, or treatment.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>What This App Does</Text>
          <Text style={styles.bulletPoint}>• Analyzes skin images using AI</Text>
          <Text style={styles.bulletPoint}>• Suggests possible skin conditions</Text>
          <Text style={styles.bulletPoint}>• Provides general care recommendations</Text>
          <Text style={styles.bulletPoint}>• Sends you a detailed report via email</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>What You Should Do</Text>
          <Text style={styles.bulletPoint}>
            ✓ Always consult a qualified healthcare professional
          </Text>
          <Text style={styles.bulletPoint}>
            ✓ Seek immediate medical attention for serious symptoms
          </Text>
          <Text style={styles.bulletPoint}>
            ✓ Use this app as a reference tool only
          </Text>
          <Text style={styles.bulletPoint}>
            ✓ Follow professional medical advice over app suggestions
          </Text>
        </View>

        <View style={styles.warningBox}>
          <Text style={styles.warningText}>
            ⚕️ If you have a medical emergency, call emergency services immediately.
          </Text>
        </View>

        <Pressable style={styles.button} onPress={handleAccept}>
          <Text style={styles.buttonText}>I Understand - Get Started</Text>
        </Pressable>

        <Text style={styles.footer}>
          By continuing, you acknowledge that you have read and understood this disclaimer.
        </Text>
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
  emoji: {
    fontSize: 60,
    textAlign: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#06b6d4',
    textAlign: 'center',
    marginBottom: 30,
  },
  card: {
    backgroundColor: '#08323a',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#06b6d4',
    marginBottom: 12,
  },
  text: {
    fontSize: 15,
    color: '#9aa0a6',
    lineHeight: 22,
    marginBottom: 10,
  },
  highlight: {
    color: '#06b6d4',
    fontWeight: 'bold',
  },
  bulletPoint: {
    fontSize: 14,
    color: '#9aa0a6',
    lineHeight: 24,
    paddingLeft: 10,
  },
  warningBox: {
    backgroundColor: '#4a1a1a',
    borderRadius: 8,
    padding: 15,
    marginBottom: 30,
    borderLeftWidth: 4,
    borderLeftColor: '#ff4444',
  },
  warningText: {
    fontSize: 14,
    color: '#ffcccc',
    fontWeight: '600',
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#06b6d4',
    paddingVertical: 16,
    paddingHorizontal: 30,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#07070a',
  },
  footer: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
