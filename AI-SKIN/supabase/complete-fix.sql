-- 🚀 COMPLETE DATABASE FIX - Run this entire script

-- Step 1: Drop everything and start fresh
DROP VIEW IF EXISTS public.assessment_history CASCADE;
DROP TABLE IF EXISTS public.analysis_results CASCADE;
DROP TABLE IF EXISTS public.assessments CASCADE;
DROP TABLE IF EXISTS public.user_profiles CASCADE;

-- Step 2: Create assessments table with correct column names
CREATE TABLE public.assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  body_part TEXT NOT NULL,
  duration TEXT NOT NULL,
  itchiness TEXT NOT NULL,
  notes TEXT,
  image_path TEXT,
  image_url TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'analyzing', 'completed', 'failed')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  analyzed_at TIMESTAMPTZ
);

-- Step 3: Create analysis_results table
CREATE TABLE public.analysis_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID REFERENCES public.assessments(id) ON DELETE CASCADE NOT NULL UNIQUE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  predicted_condition TEXT NOT NULL,
  confidence_score DECIMAL(5, 4) NOT NULL CHECK (confidence_score >= 0 AND confidence_score <= 1),
  alternative_predictions JSONB,
  recommendations TEXT[],
  severity_level TEXT CHECK (severity_level IN ('low', 'medium', 'high', 'urgent')),
  description TEXT,
  causes TEXT[],
  treatments TEXT[],
  precautions TEXT[],
  model_version TEXT DEFAULT '1.0',
  processing_time_ms INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Step 4: Create user_profiles table
CREATE TABLE public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone_number TEXT,
  date_of_birth DATE,
  gender TEXT CHECK (gender IN ('male', 'female', 'other', 'prefer_not_to_say')),
  medical_conditions TEXT[],
  allergies TEXT[],
  current_medications TEXT[],
  notification_preferences JSONB DEFAULT '{"email": true, "push": true}'::jsonb,
  language TEXT DEFAULT 'en',
  theme TEXT DEFAULT 'dark',
  share_data_for_research BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Step 5: Create indexes
CREATE INDEX idx_assessments_user_id ON public.assessments(user_id);
CREATE INDEX idx_assessments_created_at ON public.assessments(created_at DESC);
CREATE INDEX idx_analysis_results_user_id ON public.analysis_results(user_id);
CREATE INDEX idx_analysis_results_assessment_id ON public.analysis_results(assessment_id);

-- Step 6: Enable Row Level Security
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analysis_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Step 7: Create RLS Policies for assessments
CREATE POLICY "Users can view own assessments" 
ON public.assessments FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own assessments" 
ON public.assessments FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own assessments" 
ON public.assessments FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own assessments" 
ON public.assessments FOR DELETE 
USING (auth.uid() = user_id);

-- Step 8: Create RLS Policies for analysis_results
CREATE POLICY "Users can view own results" 
ON public.analysis_results FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own results" 
ON public.analysis_results FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Step 9: Create RLS Policies for user_profiles
CREATE POLICY "Users can view own profile" 
ON public.user_profiles FOR SELECT 
USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" 
ON public.user_profiles FOR INSERT 
WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile" 
ON public.user_profiles FOR UPDATE 
USING (auth.uid() = id);

-- Step 10: Create the view with correct column names
CREATE VIEW public.assessment_history AS
SELECT 
  a.id AS assessment_id,
  a.user_id,
  a.body_part,
  a.duration,
  a.itchiness,
  a.notes,
  a.image_url,
  a.status,
  a.created_at AS assessment_created_at,
  a.analyzed_at,
  ar.predicted_condition,
  ar.confidence_score,
  ar.recommendations,
  ar.severity_level,
  ar.alternative_predictions
FROM public.assessments a
LEFT JOIN public.analysis_results ar ON a.id = ar.assessment_id;

-- Step 11: Create functions
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 12: Create triggers
DROP TRIGGER IF EXISTS set_updated_at ON public.user_profiles;
CREATE TRIGGER set_updated_at
BEFORE UPDATE ON public.user_profiles
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

-- ✅ Done! Tables created with correct schema
