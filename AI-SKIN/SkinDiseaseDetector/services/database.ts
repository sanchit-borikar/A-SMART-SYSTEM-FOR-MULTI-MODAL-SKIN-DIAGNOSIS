/**
 * Database Service
 * Handles all database operations with Supabase
 */

import { supabase } from '../lib/supabase';
import { readAsStringAsync } from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';

// ==================== TYPES ====================

export interface Assessment {
  id: string;
  user_id: string;
  body_part: string;
  duration: string;
  itchiness: string;
  notes: string | null;
  image_path: string | null;
  image_url: string | null;
  status: 'pending' | 'analyzing' | 'completed' | 'failed';
  created_at: string;
  analyzed_at: string | null;
}

export interface AnalysisResult {
  id: string;
  assessment_id: string;
  user_id: string;
  predicted_condition: string;
  confidence_score: number;
  alternative_predictions: Array<{ label: string; confidence: number }> | null;
  recommendations: string[];
  severity_level: 'low' | 'medium' | 'high' | 'urgent' | null;
  description: string | null;
  causes: string[] | null;
  treatments: string[] | null;
  precautions: string[] | null;
  model_version: string;
  processing_time_ms: number | null;
  created_at: string;
}

export interface AssessmentHistory {
  assessment_id: string;
  user_id: string;
  body_part: string;
  duration: string;
  itchiness: string;
  notes: string | null;
  image_url: string | null;
  status: string;
  assessment_created_at: string;
  analyzed_at: string | null;
  predicted_condition: string | null;
  confidence_score: number | null;
  recommendations: string[] | null;
  severity_level: string | null;
  alternative_predictions: any;
}

export interface UserProfile {
  id: string;
  full_name: string | null;
  phone_number: string | null;
  date_of_birth: string | null;
  gender: 'male' | 'female' | 'other' | 'prefer_not_to_say' | null;
  medical_conditions: string[] | null;
  allergies: string[] | null;
  current_medications: string[] | null;
  notification_preferences: any;
  language: string;
  theme: string;
  share_data_for_research: boolean;
  created_at: string;
  updated_at: string;
}

// ==================== DATABASE SERVICE ====================

class DatabaseService {
  // ========== ASSESSMENTS ==========

  /**
   * Create a new assessment with image upload
   */
  async createAssessment(
    symptoms: {
      bodyPart: string;
      duration: string;
      itchiness: string;
      notes: string;
    },
    imageUri: string
  ): Promise<{ data: Assessment | null; error: any }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // 1. Upload image to Supabase Storage
      const { imagePath, imageUrl, error: uploadError } = await this.uploadImage(
        user.id,
        imageUri
      );

      if (uploadError) {
        console.error('Image upload error:', uploadError);
        throw uploadError;
      }

      // 2. Create assessment record
      const { data, error } = await supabase
        .from('assessments')
        .insert({
          user_id: user.id,
          body_part: symptoms.bodyPart,
          duration: symptoms.duration,
          itchiness: symptoms.itchiness,
          notes: symptoms.notes || null,
          image_path: imagePath,
          image_url: imageUrl,
          status: 'analyzing',
        })
        .select()
        .single();

      if (error) throw error;

      return { data, error: null };
    } catch (error: any) {
      console.error('Create assessment error:', error);
      return { data: null, error };
    }
  }

  /**
   * Update assessment status
   */
  async updateAssessmentStatus(
    assessmentId: string,
    status: 'pending' | 'analyzing' | 'completed' | 'failed'
  ): Promise<{ error: any }> {
    try {
      const updates: any = { status };
      if (status === 'completed') {
        updates.analyzed_at = new Date().toISOString();
      }

      const { error } = await supabase
        .from('assessments')
        .update(updates)
        .eq('id', assessmentId);

      return { error };
    } catch (error: any) {
      console.error('Update assessment status error:', error);
      return { error };
    }
  }

  /**
   * Get user's assessments
   */
  async getUserAssessments(limit = 20): Promise<{ data: Assessment[] | null; error: any }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('assessments')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return { data, error: null };
    } catch (error: any) {
      console.error('Get assessments error:', error);
      return { data: null, error };
    }
  }

  // ========== ANALYSIS RESULTS ==========

  /**
   * Save analysis result from ML model
   */
  async saveAnalysisResult(
    assessmentId: string,
    result: {
      label: string;
      confidence: number;
      recommendations: string[];
      alternativePredictions?: Array<{ label: string; confidence: number }>;
      severityLevel?: 'low' | 'medium' | 'high' | 'urgent';
      processingTimeMs?: number;
      geminiRecommendations?: {
        homeRemedies: string[];
        precautions: string[];
        dietaryAdvice: {
          foodsToEat: string[];
          foodsToAvoid: string[];
        };
        warningSignsSeekDoctor: string[];
        dailyCareRoutine: string[];
      };
    }
  ): Promise<{ data: AnalysisResult | null; error: any }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const insertData: any = {
        assessment_id: assessmentId,
        user_id: user.id,
        predicted_condition: result.label,
        confidence_score: result.confidence,
        recommendations: result.recommendations,
        alternative_predictions: result.alternativePredictions || null,
        severity_level: result.severityLevel || null,
        processing_time_ms: result.processingTimeMs || null,
        model_version: '1.0',
      };

      // Add Gemini recommendations if available
      if (result.geminiRecommendations) {
        insertData.gemini_home_remedies = result.geminiRecommendations.homeRemedies;
        insertData.precautions = result.geminiRecommendations.precautions;
        insertData.gemini_dietary_advice = result.geminiRecommendations.dietaryAdvice;
        insertData.gemini_warning_signs = result.geminiRecommendations.warningSignsSeekDoctor;
        insertData.gemini_daily_care_routine = result.geminiRecommendations.dailyCareRoutine;
      }

      const { data, error } = await supabase
        .from('analysis_results')
        .insert(insertData)
        .select()
        .single();

      if (error) throw error;

      // Update assessment status to completed
      await this.updateAssessmentStatus(assessmentId, 'completed');

      return { data, error: null };
    } catch (error: any) {
      console.error('Save analysis result error:', error);
      return { data: null, error };
    }
  }

  /**
   * Get analysis result for an assessment
   */
  async getAnalysisResult(assessmentId: string): Promise<{ data: AnalysisResult | null; error: any }> {
    try {
      const { data, error } = await supabase
        .from('analysis_results')
        .select('*')
        .eq('assessment_id', assessmentId)
        .single();

      if (error) throw error;

      return { data, error: null };
    } catch (error: any) {
      console.error('Get analysis result error:', error);
      return { data: null, error };
    }
  }

  // ========== ASSESSMENT HISTORY ==========

  /**
   * Get user's complete assessment history (assessments + results)
   */
  async getAssessmentHistory(limit = 20): Promise<{ data: AssessmentHistory[] | null; error: any }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('assessment_history')
        .select('*')
        .eq('user_id', user.id)
        .order('assessment_created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return { data, error: null };
    } catch (error: any) {
      console.error('Get assessment history error:', error);
      return { data: null, error };
    }
  }

  // ========== USER PROFILE ==========

  /**
   * Get user profile
   */
  async getUserProfile(): Promise<{ data: UserProfile | null; error: any }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') throw error; // Ignore "not found" error

      return { data, error: null };
    } catch (error: any) {
      console.error('Get user profile error:', error);
      return { data: null, error };
    }
  }

  /**
   * Update user profile
   */
  async updateUserProfile(updates: Partial<UserProfile>): Promise<{ error: any }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { error } = await supabase
        .from('user_profiles')
        .upsert({
          id: user.id,
          ...updates,
          updated_at: new Date().toISOString(),
        });

      return { error };
    } catch (error: any) {
      console.error('Update user profile error:', error);
      return { error };
    }
  }

  // ========== IMAGE STORAGE ==========

  /**
   * Upload image to Supabase Storage
   */
  private async uploadImage(
    userId: string,
    imageUri: string
  ): Promise<{ imagePath: string | null; imageUrl: string | null; error: any }> {
    try {
      // Read image as base64 using legacy API
      const base64 = await readAsStringAsync(imageUri, {
        encoding: 'base64',
      });

      // Generate unique filename
      const timestamp = Date.now();
      const filename = `${timestamp}.jpg`;
      const filePath = `${userId}/${filename}`;

      // Convert base64 to array buffer
      const arrayBuffer = decode(base64);

      // Upload to Supabase Storage
      const { data, error } = await supabase.storage
        .from('skin-images')
        .upload(filePath, arrayBuffer, {
          contentType: 'image/jpeg',
          upsert: false,
        });

      if (error) throw error;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('skin-images')
        .getPublicUrl(filePath);

      return {
        imagePath: filePath,
        imageUrl: urlData.publicUrl,
        error: null,
      };
    } catch (error: any) {
      console.error('Upload image error:', error);
      return { imagePath: null, imageUrl: null, error };
    }
  }

  /**
   * Delete image from Supabase Storage
   */
  async deleteImage(imagePath: string): Promise<{ error: any }> {
    try {
      const { error } = await supabase.storage
        .from('skin-images')
        .remove([imagePath]);

      return { error };
    } catch (error: any) {
      console.error('Delete image error:', error);
      return { error };
    }
  }

  // ========== STATISTICS ==========

  /**
   * Get user statistics
   */
  async getUserStats(): Promise<{
    data: {
      totalAssessments: number;
      completedAssessments: number;
      pendingAssessments: number;
      mostCommonCondition: string | null;
      avgConfidence: number;
    } | null;
    error: any;
  }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Get all assessments
      const { data: assessments } = await supabase
        .from('assessments')
        .select('status')
        .eq('user_id', user.id);

      // Get all results
      const { data: results } = await supabase
        .from('analysis_results')
        .select('predicted_condition, confidence_score')
        .eq('user_id', user.id);

      const totalAssessments = assessments?.length || 0;
      const completedAssessments = assessments?.filter(a => a.status === 'completed').length || 0;
      const pendingAssessments = assessments?.filter(a => a.status === 'pending' || a.status === 'analyzing').length || 0;

      // Find most common condition
      const conditionCounts: { [key: string]: number } = {};
      results?.forEach(r => {
        conditionCounts[r.predicted_condition] = (conditionCounts[r.predicted_condition] || 0) + 1;
      });
      const mostCommonCondition = Object.keys(conditionCounts).length > 0
        ? Object.entries(conditionCounts).sort((a, b) => b[1] - a[1])[0][0]
        : null;

      // Calculate average confidence
      const avgConfidence = results && results.length > 0
        ? results.reduce((sum, r) => sum + r.confidence_score, 0) / results.length
        : 0;

      return {
        data: {
          totalAssessments,
          completedAssessments,
          pendingAssessments,
          mostCommonCondition,
          avgConfidence,
        },
        error: null,
      };
    } catch (error: any) {
      console.error('Get user stats error:', error);
      return { data: null, error };
    }
  }
}

export const db = new DatabaseService();
