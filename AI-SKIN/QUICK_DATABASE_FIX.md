# 🔧 Quick Fix for Database Errors

## What's Happening

You're seeing these errors:
1. ✅ **Images ARE uploading** - Working perfectly! ✓
2. ❌ **Symptoms not saving** - Error: `Could not find 'body_part' column`
3. ❌ **History showing error** - Error: `column assessment_history.created_at does not exist`

## Why This Happens

Supabase's schema cache is outdated. The tables exist but Supabase needs to refresh its cache.

---

## ✅ SOLUTION (2 Steps - Takes 1 Minute)

### Step 1: Refresh the View in Supabase

1. **Go to Supabase SQL Editor**
   - Visit: https://supabase.com/dashboard/project/tgwbghkdkwxxtsrpdkmf
   - Click **"SQL Editor"** → **"New Query"**

2. **Run This SQL** (copy-paste):
   ```sql
   -- Drop and recreate the view with correct column names
   DROP VIEW IF EXISTS public.assessment_history;
   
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
   ```

3. **Click "Run"** - Wait for "Success" message

### Step 2: Reload Your App

In the Expo terminal, press **`r`** to reload the app.

---

## ✅ What Gets Fixed

After these 2 steps:

1. ✅ **Symptoms WILL save** to database
   - body_part, duration, itchiness, notes all stored
2. ✅ **History WILL work** 
   - Shows all your past assessments
   - With images and results
3. ✅ **Images continue to work** 
   - Already working, will keep working

---

## Where Your Data Is Currently

Right now when you upload:

| What | Where It Goes | Status |
|------|---------------|--------|
| 📸 **Photo** | ✅ Supabase Storage → `skin-images` bucket | **WORKING** |
| 📝 **Symptoms** | ⚠️ Database → `assessments` table | Schema cache error |
| 📊 **Results** | ⚠️ Database → `analysis_results` table | Schema cache error |
| 📜 **History** | ⚠️ Database View → `assessment_history` | Missing column |

After the fix, all ✅ will be working!

---

## How to Verify It's Fixed

1. **In Supabase Dashboard:**
   - Go to **Table Editor** → **assessments**
   - You should see rows with:
     - `body_part`: "Legs"
     - `duration`: "2-4 weeks"
     - `itchiness`: "Moderate"
     - `notes`: "Irritation"
     - `image_url`: Your uploaded image URL
   
2. **In Your App:**
   - Create a new assessment
   - Console should show: `✅ Assessment created with ID: ...`
   - Go to **History** screen
   - You should see your assessments listed!

---

## If Still Not Working

### Option A: Full Reset (Nuclear Option)

Run this in Supabase SQL Editor:

```sql
-- Drop everything and start fresh
DROP VIEW IF EXISTS public.assessment_history;
DROP TABLE IF EXISTS public.analysis_results CASCADE;
DROP TABLE IF EXISTS public.assessments CASCADE;
DROP TABLE IF EXISTS public.user_profiles CASCADE;

-- Now run the entire simple-setup.sql file again
```

Then copy and paste the entire content from `simple-setup.sql` and run it.

### Option B: Check Table Structure

Run this query to verify tables exist:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public';
```

Should show:
- assessments ✓
- analysis_results ✓
- user_profiles ✓

---

## Need Help?

1. Check terminal for console logs after creating assessment
2. Look for error messages in Supabase logs
3. Verify you're logged in (auth token valid)
4. Make sure RLS policies are set up

The main issue is just the schema cache - running that SQL query will fix it! 🎉
