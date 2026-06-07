-- Check what columns actually exist in the assessments table
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'assessments'
ORDER BY ordinal_position;
