/**
 * History Screen
 * Displays user's past assessments and results from Supabase
 */

import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Image,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { db, AssessmentHistory } from '../services/database';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function HistoryScreen() {
  const router = useRouter();
  const [history, setHistory] = useState<AssessmentHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    loadHistory();
    loadStats();
  }, []);

  const loadHistory = async () => {
    try {
      const { data, error } = await db.getAssessmentHistory(20);
      if (error) {
        console.error('Error loading history:', error);
      } else {
        setHistory(data || []);
      }
    } catch (error) {
      console.error('Load history error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadStats = async () => {
    try {
      const { data, error } = await db.getUserStats();
      if (error) {
        console.error('Error loading stats:', error);
      } else {
        setStats(data);
      }
    } catch (error) {
      console.error('Load stats error:', error);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadHistory();
    loadStats();
  };

  const handleViewDetails = async (assessmentId: string) => {
    // Store the assessment ID and flag that we came from history
    await AsyncStorage.setItem('lastAssessmentId', assessmentId);
    await AsyncStorage.setItem('fromHistory', 'true');
    router.push('/results');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return '#10b981';
      case 'analyzing':
        return '#f59e0b';
      case 'pending':
        return '#6b7280';
      case 'failed':
        return '#ef4444';
      default:
        return '#9aa0a6';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return '✅';
      case 'analyzing':
        return '⏳';
      case 'pending':
        return '🕐';
      case 'failed':
        return '❌';
      default:
        return '❓';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return 'Today at ' + date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.backButton}>← Back</Text>
          </Pressable>
          <Text style={styles.title}>History</Text>
          <View style={{ width: 60 }} />
        </View>
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#06b6d4" />
          <Text style={styles.loadingText}>Loading your history...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backButton}>← Back</Text>
        </Pressable>
        <Text style={styles.title}>History</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#06b6d4"
          />
        }
      >
        {/* Statistics Card */}
        {stats && (
          <View style={styles.statsCard}>
            <Text style={styles.statsTitle}>📊 Your Statistics</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.totalAssessments}</Text>
                <Text style={styles.statLabel}>Total</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.completedAssessments}</Text>
                <Text style={styles.statLabel}>Completed</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.pendingAssessments}</Text>
                <Text style={styles.statLabel}>Pending</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>
                  {(stats.avgConfidence * 100).toFixed(0)}%
                </Text>
                <Text style={styles.statLabel}>Avg Model Conf.</Text>
              </View>
            </View>
            {stats.mostCommonCondition && (
              <View style={styles.mostCommon}>
                <Text style={styles.mostCommonLabel}>Most Common: </Text>
                <Text style={styles.mostCommonValue}>{stats.mostCommonCondition}</Text>
              </View>
            )}
          </View>
        )}

        {/* History List */}
        <Text style={styles.sectionTitle}>Recent Assessments</Text>

        {history.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>📋</Text>
            <Text style={styles.emptyTitle}>No Assessments Yet</Text>
            <Text style={styles.emptyText}>
              Start your first skin assessment to see your history here
            </Text>
            <Pressable
              style={styles.startButton}
              onPress={() => router.push('/assessment')}
            >
              <Text style={styles.startButtonText}>Start Assessment</Text>
            </Pressable>
          </View>
        ) : (
          history.map((item) => (
            <Pressable
              key={item.assessment_id}
              style={styles.historyCard}
              onPress={() => item.status === 'completed' && handleViewDetails(item.assessment_id)}
              disabled={item.status !== 'completed'}
            >
              {/* Image */}
              <View style={styles.cardLeft}>
                {item.image_url ? (
                  <Image source={{ uri: item.image_url }} style={styles.thumbnail} />
                ) : (
                  <View style={[styles.thumbnail, styles.placeholderImage]}>
                    <Text style={styles.placeholderEmoji}>📷</Text>
                  </View>
                )}
              </View>

              {/* Content */}
              <View style={styles.cardContent}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardDate}>{formatDate(item.assessment_created_at)}</Text>
                  <View style={styles.statusBadge}>
                    <Text style={styles.statusEmoji}>{getStatusIcon(item.status)}</Text>
                    <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
                      {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardBody}>
                  <Text style={styles.bodyPart}>📍 {item.body_part}</Text>
                  <Text style={styles.symptoms}>
                    {item.itchiness} itchiness • {item.duration}
                  </Text>
                </View>

                {item.predicted_condition && (
                  <View style={styles.resultPreview}>
                    <Text style={styles.resultLabel}>Result:</Text>
                    <Text style={styles.resultCondition}>{item.predicted_condition}</Text>
                    {item.confidence_score && (
                      <Text style={styles.resultConfidence}>
                        {(item.confidence_score * 100).toFixed(1)}% model conf.
                      </Text>
                    )}
                  </View>
                )}

                {item.status === 'completed' && (
                  <Text style={styles.viewDetails}>Tap to view details →</Text>
                )}
              </View>
            </Pressable>
          ))
        )}
      </ScrollView>

      {/* Floating Health Assistant Button */}
      <Pressable
        style={styles.floatingButton}
        onPress={() => router.push('/assistant')}
      >
        <Text style={styles.floatingButtonIcon}>🤖</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#07070a',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#1f1f23',
  },
  backButton: {
    fontSize: 16,
    color: '#06b6d4',
    fontWeight: '600',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#9aa0a6',
    marginTop: 16,
  },
  scrollContent: {
    padding: 20,
  },
  statsCard: {
    backgroundColor: '#1a1a1d',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#2a2a2f',
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#06b6d4',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#9aa0a6',
  },
  mostCommon: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#2a2a2f',
  },
  mostCommonLabel: {
    fontSize: 14,
    color: '#9aa0a6',
  },
  mostCommonValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#06b6d4',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#9aa0a6',
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 40,
  },
  startButton: {
    backgroundColor: '#06b6d4',
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 12,
  },
  startButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  historyCard: {
    backgroundColor: '#1a1a1d',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#2a2a2f',
  },
  cardLeft: {
    marginRight: 16,
  },
  thumbnail: {
    width: 80,
    height: 80,
    borderRadius: 12,
    backgroundColor: '#2a2a2f',
  },
  placeholderImage: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderEmoji: {
    fontSize: 32,
  },
  cardContent: {
    flex: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardDate: {
    fontSize: 12,
    color: '#9aa0a6',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#2a2a2f',
  },
  statusEmoji: {
    fontSize: 12,
    marginRight: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  cardBody: {
    marginBottom: 8,
  },
  bodyPart: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
  },
  symptoms: {
    fontSize: 13,
    color: '#9aa0a6',
  },
  resultPreview: {
    backgroundColor: '#0f1419',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  resultLabel: {
    fontSize: 11,
    color: '#9aa0a6',
    marginBottom: 4,
  },
  resultCondition: {
    fontSize: 15,
    fontWeight: '600',
    color: '#06b6d4',
    marginBottom: 4,
  },
  resultConfidence: {
    fontSize: 12,
    color: '#9aa0a6',
  },
  viewDetails: {
    fontSize: 12,
    color: '#06b6d4',
    marginTop: 8,
    fontWeight: '600',
  },
  floatingButton: {
    position: 'absolute',
    bottom: 30,
    right: 20,
    width: 60,
    height: 60,
    backgroundColor: '#06b6d4',
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#06b6d4',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  floatingButtonIcon: {
    fontSize: 30,
  },
});
