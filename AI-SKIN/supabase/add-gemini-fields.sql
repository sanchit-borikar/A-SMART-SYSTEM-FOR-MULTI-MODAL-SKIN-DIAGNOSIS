-- Add Gemini AI recommendation fields to analysis_results table
-- Run this in Supabase SQL Editor

ALTER TABLE public.analysis_results
ADD COLUMN IF NOT EXISTS gemini_home_remedies TEXT[],
ADD COLUMN IF NOT EXISTS gemini_dietary_advice JSONB,
ADD COLUMN IF NOT EXISTS gemini_warning_signs TEXT[],
ADD COLUMN IF NOT EXISTS gemini_daily_care_routine TEXT[];

-- Update existing records to have empty arrays/objects
UPDATE public.analysis_results
SET 
  gemini_home_remedies = COALESCE(gemini_home_remedies, ARRAY[]::TEXT[]),
  gemini_dietary_advice = COALESCE(gemini_dietary_advice, '{}'::JSONB),
  gemini_warning_signs = COALESCE(gemini_warning_signs, ARRAY[]::TEXT[]),
  gemini_daily_care_routine = COALESCE(gemini_daily_care_routine, ARRAY[]::TEXT[])
WHERE gemini_home_remedies IS NULL;
