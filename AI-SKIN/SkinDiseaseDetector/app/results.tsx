/**
 * Results Screen
 * Displays AI analysis results from Supabase database
 */

import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PredictionResult } from '../utils/api';
import { db } from '../services/database';

export default function ResultsScreen() {
  const router = useRouter();
  const [result, setResult] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [fromHistory, setFromHistory] = useState(false);

  useEffect(() => {
    loadResults();
  }, []);

  const loadResults = async () => {
    try {
      // Get the assessment ID from AsyncStorage
      const assessmentId = await AsyncStorage.getItem('lastAssessmentId');
      // Check if we came from history page
      const fromHistoryFlag = await AsyncStorage.getItem('fromHistory');
      setFromHistory(fromHistoryFlag === 'true');
      
      if (assessmentId) {
        // Load from database
        console.log('Loading results from database for assessment:', assessmentId);
        const { data, error } = await db.getAnalysisResult(assessmentId);
        
        if (error) {
          console.error('Database error:', error);
          // Fall back to AsyncStorage
          await loadFromAsyncStorage();
        } else if (data) {
          console.log('Loaded results from database:', data);
          setResult({
            label: data.predicted_condition,
            confidence: data.confidence_score,
            recommendations: data.recommendations || [],
            alternative_predictions: data.alternative_predictions,
            severity_level: data.severity_level,
          });
        } else {
          // No data yet, try AsyncStorage
          await loadFromAsyncStorage();
        }
      } else {
        // No assessment ID, try AsyncStorage
        await loadFromAsyncStorage();
      }
    } catch (error) {
      console.error('Error loading results:', error);
      Alert.alert('Error', 'Failed to load results');
      router.replace('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const loadFromAsyncStorage = async () => {
    const savedResult = await AsyncStorage.getItem('lastAnalysisResult');
    if (savedResult) {
      console.log('Loading results from AsyncStorage');
      setResult(JSON.parse(savedResult));
    } else {
      Alert.alert('Error', 'No results found');
      router.replace('/dashboard');
    }
  };

  const handleBackToHistory = async () => {
    // Clear the history flag
    await AsyncStorage.removeItem('fromHistory');
    router.back();
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return '#06b6d4';
    if (confidence >= 0.6) return '#fbbf24';
    return '#f87171';
  };

  const getConfidenceText = (confidence: number) => {
    if (confidence >= 0.8) return 'High confidence';
    if (confidence >= 0.6) return 'Moderate confidence';
    return 'Low confidence - consider retaking photo';
  };

  if (!result || loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#06b6d4" />
          <Text style={styles.loadingText}>Loading results...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const confidencePercent = (result.confidence * 100).toFixed(1);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.emoji}>✅</Text>
          <Text style={styles.title}>Analysis Complete</Text>
          <Text style={styles.subtitle}>
            Your results are ready. Check your email for a detailed report.
          </Text>
        </View>

        {/* Main Result Card */}
        <View style={styles.resultCard}>
          <Text style={styles.resultLabel}>Detected Condition</Text>
          <Text style={styles.resultDisease}>{result.label}</Text>
          
          <View style={styles.confidenceContainer}>
            <View style={styles.confidenceBar}>
              <View
                style={[
                  styles.confidenceFill,
                  {
                    width: `${confidencePercent}%` as any,
                    backgroundColor: getConfidenceColor(result.confidence),
                  },
                ]}
              />
            </View>
            <Text style={styles.confidenceText}>
              {confidencePercent}% Model Confidence
            </Text>
            <Text style={styles.confidenceSubtext}>
              (AI prediction score from EfficientNet-B2 model)
            </Text>
          </View>
          
          <Text style={[styles.confidenceNote, { color: getConfidenceColor(result.confidence) }]}>
            {getConfidenceText(result.confidence)}
          </Text>
        </View>

        {/* Recommendations */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💊 Recommended Care Steps</Text>
          <View style={styles.recommendationsCard}>
            {result.recommendations.map((rec: string, index: number) => (
              <View key={index} style={styles.recommendationItem}>
                <Text style={styles.recommendationBullet}>•</Text>
                <Text style={styles.recommendationText}>{rec}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* When to See a Doctor */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🏥 When to See a Doctor</Text>
          <View style={styles.warningCard}>
            <Text style={styles.warningText}>Consult a healthcare professional if:</Text>
            <Text style={styles.warningBullet}>• Symptoms worsen or don't improve in 7-10 days</Text>
            <Text style={styles.warningBullet}>• You experience severe pain or discomfort</Text>
            <Text style={styles.warningBullet}>• The area shows signs of infection (pus, spreading redness)</Text>
            <Text style={styles.warningBullet}>• You have a fever or other systemic symptoms</Text>
            <Text style={styles.warningBullet}>• You're unsure about the diagnosis</Text>
          </View>
        </View>

        {/* Medical Disclaimer */}
        <View style={styles.disclaimerCard}>
          <Text style={styles.disclaimerTitle}>⚠️ Important Medical Disclaimer</Text>
          <Text style={styles.disclaimerText}>
            This app uses an AI model (EfficientNet-B2) trained on skin condition images. 
            The confidence score shown is the model's prediction certainty, NOT a medical accuracy guarantee.{'\n\n'}
            This provides preliminary suggestions based on AI analysis, NOT medical diagnoses. 
            Always consult a qualified healthcare professional for proper diagnosis and treatment. 
            Do not use this app as a substitute for professional medical advice.
          </Text>
        </View>

        {/* Follow-up Info */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>📧 What's Next?</Text>
          <Text style={styles.infoText}>
            • A detailed report has been sent to your email{'\n'}
            • We'll check in with you in 2 days to see how you're feeling{'\n'}
            • You can start a new assessment anytime from the dashboard
          </Text>
        </View>

        {/* Action Buttons */}
        {fromHistory ? (
          <Pressable
            style={styles.primaryButton}
            onPress={handleBackToHistory}
          >
            <Text style={styles.primaryButtonText}>← Back to History</Text>
          </Pressable>
        ) : (
          <Pressable
            style={styles.primaryButton}
            onPress={() => router.push('/assessment')}
          >
            <Text style={styles.primaryButtonText}>Start New Assessment</Text>
          </Pressable>
        )}

        <Pressable
          style={styles.secondaryButton}
          onPress={() => router.replace('/dashboard')}
        >
          <Text style={styles.secondaryButtonText}>Return to Dashboard</Text>
        </Pressable>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    color: '#9aa0a6',
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  emoji: {
    fontSize: 60,
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#06b6d4',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#9aa0a6',
    textAlign: 'center',
  },
  resultCard: {
    backgroundColor: '#08323a',
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#0d4d5e',
  },
  resultLabel: {
    fontSize: 14,
    color: '#9aa0a6',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  resultDisease: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#06b6d4',
    marginBottom: 20,
  },
  confidenceContainer: {
    marginBottom: 12,
  },
  confidenceBar: {
    height: 8,
    backgroundColor: '#1a1a2e',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  confidenceFill: {
    height: '100%',
    borderRadius: 4,
  },
  confidenceText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  confidenceSubtext: {
    fontSize: 11,
    color: '#9aa0a6',
    marginTop: 4,
    fontStyle: 'italic',
  },
  confidenceNote: {
    fontSize: 13,
    fontStyle: 'italic',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
  },
  recommendationsCard: {
    backgroundColor: '#08323a',
    borderRadius: 12,
    padding: 20,
  },
  recommendationItem: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  recommendationBullet: {
    fontSize: 18,
    color: '#06b6d4',
    marginRight: 12,
    fontWeight: 'bold',
  },
  recommendationText: {
    flex: 1,
    fontSize: 15,
    color: '#9aa0a6',
    lineHeight: 22,
  },
  warningCard: {
    backgroundColor: '#2a1a1a',
    borderRadius: 12,
    padding: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#ff6b6b',
  },
  warningText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#ffcccc',
    marginBottom: 12,
  },
  warningBullet: {
    fontSize: 14,
    color: '#ffcccc',
    marginBottom: 8,
    paddingLeft: 8,
  },
  disclaimerCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#fbbf24',
  },
  disclaimerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fbbf24',
    marginBottom: 8,
  },
  disclaimerText: {
    fontSize: 13,
    color: '#9aa0a6',
    lineHeight: 20,
  },
  infoCard: {
    backgroundColor: '#08323a',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#06b6d4',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#9aa0a6',
    lineHeight: 22,
  },
  primaryButton: {
    backgroundColor: '#06b6d4',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#07070a',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#06b6d4',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#06b6d4',
  },
});
