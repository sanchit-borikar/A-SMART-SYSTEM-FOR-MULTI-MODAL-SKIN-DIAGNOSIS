/**
 * Assessment Screen
 * Multi-step form for symptoms + image capture/upload
 * Now integrated with Supabase database
 */

import { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, StyleSheet, Pressable, ScrollView, Alert, ActivityIndicator, Image, Animated } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useAuth } from '../contexts/AuthContext';
import { analyzeSkinCondition, SymptomsData } from '../utils/api';
import { db } from '../services/database';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Step = 'symptoms' | 'camera' | 'preview';

export default function AssessmentScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [step, setStep] = useState<Step>('symptoms');
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  
  // Form data
  const [itchiness, setItchiness] = useState('');
  const [duration, setDuration] = useState('');
  const [bodyPart, setBodyPart] = useState('');
  const [notes, setNotes] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Countdown timer state (45 seconds)
  const [timeRemaining, setTimeRemaining] = useState(45);
  const progressAnim = useRef(new Animated.Value(0)).current;

  // Countdown effect
  useEffect(() => {
    let interval: any = null;
    
    if (isAnalyzing) {
      // Reset timer when analysis starts
      setTimeRemaining(45);
      
      // Animate progress bar from 0 to 100% over 45 seconds
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 45000, // 45 seconds
        useNativeDriver: false,
      }).start();

      // Countdown every second
      interval = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      // Reset when analysis completes
      progressAnim.setValue(0);
      setTimeRemaining(45);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isAnalyzing]);

  const handleSymptomsNext = () => {
    if (!itchiness || !duration || !bodyPart) {
      Alert.alert('Missing Information', 'Please answer all questions before continuing');
      return;
    }
    setStep('camera');
  };

  const handleCameraCapture = async () => {
    if (!cameraPermission?.granted) {
      const { granted } = await requestCameraPermission();
      if (!granted) {
        Alert.alert('Permission Required', 'Camera access is needed to take photos');
        return;
      }
    }
    
    // For now, use image picker instead of camera view (simpler implementation)
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
      setStep('preview');
    }
  };

  const handleImagePicker = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
      setStep('preview');
    }
  };

  const handleAnalyze = async () => {
    if (!imageUri) {
      Alert.alert('Error', 'No image selected');
      return;
    }

    setIsAnalyzing(true);

    try {
      // Get user email from Supabase auth
      const userEmail = user?.email || 'user@example.com';

      const symptoms: SymptomsData = {
        itchiness,
        duration,
        bodyPart,
        notes,
        email: userEmail,
      };

      console.log('Starting analysis with:', symptoms);
      
      // 1. Create assessment record in Supabase and upload image (ENABLED)
      console.log('📊 Creating assessment in database...');
      
      let assessment: any = null;
      let dbError: any = null;
      
      try {
        const result = await db.createAssessment(symptoms, imageUri);
        assessment = result.data;
        dbError = result.error;
        
        if (dbError || !assessment) {
          console.warn('Database error (continuing without it):', dbError?.message);
          // Continue without database - don't throw error
        } else {
          console.log('✅ Assessment created with ID:', assessment.id);
        }
      } catch (err: any) {
        console.warn('Database unavailable (continuing without it):', err.message);
        // Continue without database
      }
      
      // 2. Send to ML backend for analysis
      const response = await analyzeSkinCondition(imageUri, symptoms);

      if (response.success && response.prediction) {
        console.log('📊 Analysis confidence:', response.prediction.confidence);
        
        // Check if confidence is too low (< 50%)
        if (response.prediction.confidence < 0.5) {
          console.log('⚠️ LOW CONFIDENCE - Blocking results!');
          
          // Update assessment status to failed if it exists
          if (assessment?.id) {
            try {
              await db.updateAssessmentStatus(assessment.id, 'failed');
              console.log('✅ Assessment marked as failed');
            } catch (err: any) {
              console.warn('Could not update assessment status:', err.message);
            }
          }
          
          // DO NOT SAVE TO ASYNC STORAGE - prevents results page from loading
          await AsyncStorage.removeItem('lastAnalysisResult');
          await AsyncStorage.removeItem('lastAssessmentId');
          
          // Reset UI state
          setIsAnalyzing(false);
          setTimeRemaining(45);
          
          // Show warning alert
          Alert.alert(
            '⚠️ Low Confidence Detection',
            `Model confidence: ${(response.prediction.confidence * 100).toFixed(1)}%\n\nThis image cannot be analyzed reliably. This may indicate:\n\n• Not a skin photo\n• Poor image quality\n• Unclear or blurry image\n\nPlease retake the photo with:\n✓ Better lighting\n✓ Clear focus on skin\n✓ Close-up of affected area`,
            [
              {
                text: 'OK - Retake Photo',
                style: 'default'
              }
            ]
          );
          return; // STOP - Do not proceed to results
        }
        
        console.log('✅ Confidence acceptable, proceeding with save...');
        
        // 3. Save analysis results to Supabase (if assessment exists)
        if (assessment?.id) {
          try {
            console.log('💾 Saving analysis results to database...');
            const { error: resultError } = await db.saveAnalysisResult(assessment.id, {
              label: response.prediction.label,
              confidence: response.prediction.confidence,
              recommendations: response.prediction.recommendations || [],
              severityLevel: response.prediction.confidence > 0.8 ? 'high' : 
                             response.prediction.confidence > 0.6 ? 'medium' : 'low',
              geminiRecommendations: response.prediction.geminiRecommendations || undefined,
            });

            if (resultError) {
              console.error('Failed to save results:', resultError);
            } else {
              console.log('✅ Analysis results saved with Gemini recommendations!');
            }

            // 4. Store assessment ID for results page
            await AsyncStorage.setItem('lastAssessmentId', assessment.id);
          } catch (err: any) {
            console.warn('Could not save to database:', err.message);
          }
        }
        
        // Store results in AsyncStorage (always, as backup)
        await AsyncStorage.setItem('lastAnalysisResult', JSON.stringify(response.prediction));
        
        // Clear history flag (we're coming from assessment, not history)
        await AsyncStorage.removeItem('fromHistory');
        
        // Navigate to results
        router.push('/results');
      } else {
        if (assessment?.id) {
          try {
            // Update assessment status to failed
            await db.updateAssessmentStatus(assessment.id, 'failed');
          } catch (err: any) {
            console.warn('Could not update assessment status:', err.message);
          }
        }
        Alert.alert('Analysis Failed', response.error || 'Unknown error occurred');
      }
    } catch (error: any) {
      console.error('Analysis error:', error);
      Alert.alert(
        'Error',
        `Failed to complete analysis: ${error.message}\n\nPlease check your connection and try again.`
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => step === 'symptoms' ? router.back() : setStep('symptoms')}>
          <Text style={styles.backButton}>← Back</Text>
        </Pressable>
        <Text style={styles.title}>Skin Assessment</Text>
        <Text style={styles.stepIndicator}>
          Step {step === 'symptoms' ? '1' : step === 'camera' ? '2' : '3'} of 3
        </Text>
      </View>

      {/* Countdown Timer Overlay */}
      {isAnalyzing && (
        <View style={styles.countdownOverlay}>
          <View style={styles.countdownCard}>
            <Text style={styles.countdownTitle}>🔬 Analyzing Your Image</Text>
            <Text style={styles.countdownSubtitle}>Our AI is examining your skin condition</Text>
            
            {/* Countdown Timer */}
            <View style={styles.timerContainer}>
              <Text style={styles.timerNumber}>{timeRemaining}</Text>
              <Text style={styles.timerLabel}>seconds remaining</Text>
            </View>

            {/* Animated Progress Bar */}
            <View style={styles.progressBarContainer}>
              <Animated.View
                style={[
                  styles.progressBar,
                  {
                    width: progressAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', '100%'],
                    }),
                  },
                ]}
              />
            </View>

            {/* Loading Indicator */}
            <ActivityIndicator size="large" color="#06b6d4" style={{ marginTop: 20 }} />
            
            <Text style={styles.countdownHint}>
              💡 This may take up to 45 seconds
            </Text>
          </View>
        </View>
      )}

      {/* Step 1: Symptoms */}
      {step === 'symptoms' && (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Text style={styles.sectionTitle}>Tell us about your symptoms</Text>

          <View style={styles.field}>
            <Text style={styles.label}>How itchy is the affected area? 🤔</Text>
            <View style={styles.optionsRow}>
              {['None', 'Mild', 'Moderate', 'Severe'].map((option) => (
                <Pressable
                  key={option}
                  style={[styles.option, itchiness === option && styles.optionSelected]}
                  onPress={() => setItchiness(option)}
                >
                  <Text style={[styles.optionText, itchiness === option && styles.optionTextSelected]}>
                    {option}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>How long have you had this condition? ⏱️</Text>
            <View style={styles.optionsRow}>
              {['< 1 week', '1-2 weeks', '2-4 weeks', '> 1 month'].map((option) => (
                <Pressable
                  key={option}
                  style={[styles.option, duration === option && styles.optionSelected]}
                  onPress={() => setDuration(option)}
                >
                  <Text style={[styles.optionText, duration === option && styles.optionTextSelected]}>
                    {option}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Which body part is affected? 👤</Text>
            <View style={styles.optionsGrid}>
              {['Face', 'Arms', 'Legs', 'Hands', 'Feet', 'Torso', 'Back', 'Other'].map((option) => (
                <Pressable
                  key={option}
                  style={[styles.gridOption, bodyPart === option && styles.optionSelected]}
                  onPress={() => setBodyPart(option)}
                >
                  <Text style={[styles.optionText, bodyPart === option && styles.optionTextSelected]}>
                    {option}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Additional notes (optional) 📝</Text>
            <TextInput
              style={styles.textArea}
              placeholder="Any other symptoms or relevant information..."
              placeholderTextColor="#6b7280"
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={4}
            />
          </View>

          <Pressable style={styles.button} onPress={handleSymptomsNext}>
            <Text style={styles.buttonText}>Next: Add Photo</Text>
          </Pressable>
        </ScrollView>
      )}

      {/* Step 2: Camera/Upload */}
      {step === 'camera' && (
        <View style={styles.cameraContainer}>
          <Text style={styles.sectionTitle}>Add a photo of the affected area</Text>
          <Text style={styles.subtitle}>Clear photos help improve analysis accuracy</Text>

          <View style={styles.cameraPlaceholder}>
            <Text style={styles.cameraEmoji}>📷</Text>
            <Text style={styles.cameraText}>Choose how to add your photo</Text>
          </View>

          <Pressable style={styles.button} onPress={handleCameraCapture}>
            <Text style={styles.buttonText}>📸 Take Photo</Text>
          </Pressable>

          <Pressable style={[styles.button, styles.secondaryButton]} onPress={handleImagePicker}>
            <Text style={styles.secondaryButtonText}>🖼️ Choose from Gallery</Text>
          </Pressable>
        </View>
      )}

      {/* Step 3: Preview & Analyze */}
      {step === 'preview' && imageUri && (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Text style={styles.sectionTitle}>Review and analyze</Text>

          <View style={styles.imagePreviewContainer}>
            <Image source={{ uri: imageUri }} style={styles.imagePreview} />
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Your Assessment Summary</Text>
            <Text style={styles.summaryText}>• Itchiness: {itchiness}</Text>
            <Text style={styles.summaryText}>• Duration: {duration}</Text>
            <Text style={styles.summaryText}>• Body part: {bodyPart}</Text>
            {notes && <Text style={styles.summaryText}>• Notes: {notes}</Text>}
          </View>

          <Pressable
            style={[styles.button, isAnalyzing && styles.buttonDisabled]}
            onPress={handleAnalyze}
            disabled={isAnalyzing}
          >
            {isAnalyzing ? (
              <ActivityIndicator color="#07070a" />
            ) : (
              <Text style={styles.buttonText}>🔬 Analyze Now</Text>
            )}
          </Pressable>

          <Pressable style={[styles.button, styles.secondaryButton]} onPress={() => setStep('camera')}>
            <Text style={styles.secondaryButtonText}>Change Photo</Text>
          </Pressable>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#07070a',
  },
  header: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#0d4d5e',
  },
  backButton: {
    fontSize: 16,
    color: '#06b6d4',
    marginBottom: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  stepIndicator: {
    fontSize: 14,
    color: '#9aa0a6',
  },
  scrollContent: {
    padding: 20,
  },
  cameraContainer: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#06b6d4',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#9aa0a6',
    marginBottom: 30,
  },
  field: {
    marginBottom: 32,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
  },
  optionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  option: {
    flex: 1,
    backgroundColor: '#08323a',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#0d4d5e',
    alignItems: 'center',
  },
  gridOption: {
    width: '23%',
    backgroundColor: '#08323a',
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#0d4d5e',
    alignItems: 'center',
  },
  optionSelected: {
    backgroundColor: '#06b6d4',
    borderColor: '#06b6d4',
  },
  optionText: {
    fontSize: 14,
    color: '#9aa0a6',
  },
  optionTextSelected: {
    color: '#07070a',
    fontWeight: 'bold',
  },
  textArea: {
    backgroundColor: '#08323a',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#fff',
    borderWidth: 1,
    borderColor: '#0d4d5e',
    minHeight: 100,
    textAlignVertical: 'top',
  },
  cameraPlaceholder: {
    backgroundColor: '#08323a',
    borderRadius: 16,
    padding: 60,
    alignItems: 'center',
    marginBottom: 30,
    borderWidth: 2,
    borderColor: '#0d4d5e',
    borderStyle: 'dashed',
  },
  cameraEmoji: {
    fontSize: 60,
    marginBottom: 16,
  },
  cameraText: {
    fontSize: 16,
    color: '#9aa0a6',
    textAlign: 'center',
  },
  imagePreviewContainer: {
    backgroundColor: '#08323a',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 24,
  },
  imagePreview: {
    width: '100%',
    height: 300,
    resizeMode: 'cover',
  },
  summaryCard: {
    backgroundColor: '#08323a',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#06b6d4',
    marginBottom: 12,
  },
  summaryText: {
    fontSize: 14,
    color: '#9aa0a6',
    marginBottom: 6,
  },
  button: {
    backgroundColor: '#06b6d4',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#07070a',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#06b6d4',
  },
  secondaryButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#06b6d4',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  // Countdown Timer Overlay Styles
  countdownOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(7, 7, 10, 0.95)',
    zIndex: 1000,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  countdownCard: {
    backgroundColor: '#08323a',
    borderRadius: 20,
    padding: 32,
    width: '90%',
    maxWidth: 400,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#06b6d4',
  },
  countdownTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#06b6d4',
    textAlign: 'center',
    marginBottom: 8,
  },
  countdownSubtitle: {
    fontSize: 16,
    color: '#9aa0a6',
    textAlign: 'center',
    marginBottom: 30,
  },
  timerContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  timerNumber: {
    fontSize: 72,
    fontWeight: 'bold',
    color: '#06b6d4',
    textShadowColor: 'rgba(6, 182, 212, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  timerLabel: {
    fontSize: 18,
    color: '#9aa0a6',
    marginTop: 8,
  },
  progressBarContainer: {
    width: '100%',
    height: 8,
    backgroundColor: '#0d4d5e',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#06b6d4',
    borderRadius: 4,
  },
  countdownHint: {
    fontSize: 14,
    color: '#9aa0a6',
    textAlign: 'center',
    marginTop: 16,
  },
});
