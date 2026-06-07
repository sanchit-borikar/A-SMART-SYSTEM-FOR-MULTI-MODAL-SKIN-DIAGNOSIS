-- Skin Disease Detector Database Schema
-- Run this in Supabase SQL Editor to create the database structure

-- ====================
-- 1. ASSESSMENTS TABLE
-- ====================
-- Stores all user symptom submissions and photo uploads
CREATE TABLE IF NOT EXISTS public.assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Symptom Information
  body_part TEXT NOT NULL,
  duration TEXT NOT NULL,
  itchiness TEXT NOT NULL,
  notes TEXT,
  
  -- Image Storage
  image_path TEXT, -- Path to image in Supabase Storage
  image_url TEXT,  -- Public URL of the image
  
  -- Analysis Status
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'analyzing', 'completed', 'failed')),
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  analyzed_at TIMESTAMPTZ,
  
  -- Metadata
  device_info JSONB, -- Optional: device/app info for debugging
  
  CONSTRAINT assessments_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_assessments_user_id ON public.assessments(user_id);
CREATE INDEX IF NOT EXISTS idx_assessments_created_at ON public.assessments(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_assessments_status ON public.assessments(status);


-- ====================
-- 2. ANALYSIS RESULTS TABLE
-- ====================
-- Stores ML model predictions and recommendations
CREATE TABLE IF NOT EXISTS public.analysis_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID REFERENCES public.assessments(id) ON DELETE CASCADE NOT NULL UNIQUE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Prediction Results
  predicted_condition TEXT NOT NULL,
  confidence_score DECIMAL(5, 4) NOT NULL CHECK (confidence_score >= 0 AND confidence_score <= 1),
  
  -- Additional Predictions (top 3-5 possibilities)
  alternative_predictions JSONB, -- Array of {label: string, confidence: number}
  
  -- Recommendations
  recommendations TEXT[], -- Array of recommendation strings
  severity_level TEXT CHECK (severity_level IN ('low', 'medium', 'high', 'urgent')),
  
  -- Medical Info
  description TEXT,
  causes TEXT[],
  treatments TEXT[],
  precautions TEXT[],
  
  -- Analysis Metadata
  model_version TEXT DEFAULT '1.0',
  processing_time_ms INTEGER,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT analysis_results_assessment_id_fkey FOREIGN KEY (assessment_id) REFERENCES public.assessments(id) ON DELETE CASCADE,
  CONSTRAINT analysis_results_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_analysis_results_assessment_id ON public.analysis_results(assessment_id);
CREATE INDEX IF NOT EXISTS idx_analysis_results_user_id ON public.analysis_results(user_id);
CREATE INDEX IF NOT EXISTS idx_analysis_results_confidence ON public.analysis_results(confidence_score DESC);


-- ====================
-- 3. USER PROFILES TABLE (Extended)
-- ====================
-- Extended user information beyond auth.users
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Personal Info
  full_name TEXT,
  phone_number TEXT,
  date_of_birth DATE,
  gender TEXT CHECK (gender IN ('male', 'female', 'other', 'prefer_not_to_say')),
  
  -- Medical History
  medical_conditions TEXT[],
  allergies TEXT[],
  current_medications TEXT[],
  
  -- App Preferences
  notification_preferences JSONB DEFAULT '{"email": true, "push": true}'::jsonb,
  language TEXT DEFAULT 'en',
  theme TEXT DEFAULT 'dark',
  
  -- Privacy
  share_data_for_research BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index
CREATE INDEX IF NOT EXISTS idx_user_profiles_id ON public.user_profiles(id);


-- ====================
-- 4. ASSESSMENT HISTORY VIEW
-- ====================
-- Convenient view combining assessments and results
CREATE OR REPLACE VIEW public.assessment_history AS
SELECT 
  a.id AS assessment_id,
  a.user_id,
  a.body_part,
  a.duration,
  a.itchiness,
  a.notes,
  a.image_url,
  a.status,
  a.created_at,
  a.analyzed_at,
  ar.predicted_condition,
  ar.confidence_score,
  ar.recommendations,
  ar.severity_level,
  ar.alternative_predictions
FROM public.assessments a
LEFT JOIN public.analysis_results ar ON a.id = ar.assessment_id
ORDER BY a.created_at DESC;


-- ====================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ====================

-- Enable RLS on all tables
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analysis_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Assessments Policies
CREATE POLICY "Users can view their own assessments"
  ON public.assessments FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own assessments"
  ON public.assessments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own assessments"
  ON public.assessments FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own assessments"
  ON public.assessments FOR DELETE
  USING (auth.uid() = user_id);

-- Analysis Results Policies
CREATE POLICY "Users can view their own results"
  ON public.analysis_results FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own results"
  ON public.analysis_results FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- User Profiles Policies
CREATE POLICY "Users can view their own profile"
  ON public.user_profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON public.user_profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.user_profiles FOR UPDATE
  USING (auth.uid() = id);


-- ====================
-- 6. FUNCTIONS & TRIGGERS
-- ====================

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for user_profiles
CREATE TRIGGER set_updated_at
BEFORE UPDATE ON public.user_profiles
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

-- Function to create user profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_profiles (id, full_name)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile when user signs up
CREATE OR REPLACE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();


-- ====================
-- 7. STORAGE BUCKET
-- ====================
-- Run these commands in Supabase Dashboard > Storage

-- Create bucket for skin images (run in SQL editor or Dashboard)
INSERT INTO storage.buckets (id, name, public)
VALUES ('skin-images', 'skin-images', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for skin-images bucket
CREATE POLICY "Users can upload their own images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'skin-images' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can view their own images"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'skin-images' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'skin-images' AND
  auth.uid()::text = (storage.foldername(name))[1]
);


-- ====================
-- 8. SAMPLE QUERIES (For Testing)
-- ====================

-- Get user's assessment history
-- SELECT * FROM public.assessment_history WHERE user_id = auth.uid() LIMIT 10;

-- Get recent analyses with high confidence
-- SELECT * FROM public.analysis_results WHERE confidence_score > 0.8 ORDER BY created_at DESC;

-- Count assessments by status
-- SELECT status, COUNT(*) FROM public.assessments GROUP BY status;

-- Average confidence score by condition
-- SELECT predicted_condition, AVG(confidence_score) as avg_confidence
-- FROM public.analysis_results
-- GROUP BY predicted_condition
-- ORDER BY avg_confidence DESC;
