# 🗄️ Supabase Database Setup Guide

## Overview
This guide will help you set up the complete database schema for the Skin Disease Detector app in Supabase.

---

## 📋 Prerequisites

- Supabase project created (you already have this)
- Project URL: `https://tgwbghkdkwxxtsrpdkmf.supabase.co`
- Access to Supabase Dashboard

---

## 🚀 Step-by-Step Setup

### Step 1: Create Storage Bucket

1. **Go to Supabase Dashboard** → https://supabase.com/dashboard/project/tgwbghkdkwxxtsrpdkmf
2. **Navigate to Storage** (left sidebar)
3. **Create new bucket:**
   - Bucket name: `skin-images`
   - Public bucket: **NO** (keep it private)
   - Click "Create bucket"

### Step 2: Run SQL Schema

1. **Navigate to SQL Editor** (left sidebar)
2. **Click "New query"**
3. **Copy the entire content** from `supabase/schema.sql`
4. **Paste into the SQL editor**
5. **Click "Run"** button (or press Ctrl+Enter)
6. **Wait for completion** - Should see "Success" message

This will create:
- ✅ 3 tables: `assessments`, `analysis_results`, `user_profiles`
- ✅ 1 view: `assessment_history`
- ✅ Row Level Security (RLS) policies
- ✅ Triggers for auto-updating timestamps
- ✅ Trigger for creating user profiles on signup
- ✅ Storage policies for image uploads

### Step 3: Verify Database Creation

Run these queries in SQL Editor to verify:

```sql
-- Check tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_type = 'BASE TABLE';

-- Should return: assessments, analysis_results, user_profiles

-- Check view exists
SELECT table_name 
FROM information_schema.views 
WHERE table_schema = 'public';

-- Should return: assessment_history

-- Check RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public';

-- All tables should have rowsecurity = true
```

### Step 4: Verify Storage Bucket

1. **Go to Storage** in Supabase Dashboard
2. **You should see** `skin-images` bucket
3. **Check policies:**
   - Upload policy: Users can upload to their own folders
   - View policy: Users can view their own images
   - Delete policy: Users can delete their own images

---

## 📊 Database Structure

### Table: `assessments`
Stores all user symptom submissions and photo uploads.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| user_id | UUID | Foreign key to auth.users |
| body_part | TEXT | Affected body area |
| duration | TEXT | How long symptoms have lasted |
| itchiness | TEXT | Itchiness level |
| notes | TEXT | Additional notes |
| image_path | TEXT | Path in Supabase Storage |
| image_url | TEXT | Public URL of image |
| status | TEXT | pending/analyzing/completed/failed |
| created_at | TIMESTAMPTZ | When created |
| analyzed_at | TIMESTAMPTZ | When analysis completed |

### Table: `analysis_results`
Stores ML model predictions and recommendations.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| assessment_id | UUID | Foreign key to assessments |
| user_id | UUID | Foreign key to auth.users |
| predicted_condition | TEXT | Disease name |
| confidence_score | DECIMAL | 0.0 to 1.0 |
| recommendations | TEXT[] | Array of care recommendations |
| severity_level | TEXT | low/medium/high/urgent |
| alternative_predictions | JSONB | Top 3-5 alternative diagnoses |
| model_version | TEXT | ML model version |
| processing_time_ms | INTEGER | Analysis duration |
| created_at | TIMESTAMPTZ | When created |

### Table: `user_profiles`
Extended user information beyond auth.users.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key, foreign key to auth.users |
| full_name | TEXT | User's full name |
| phone_number | TEXT | Phone number |
| date_of_birth | DATE | Birth date |
| gender | TEXT | male/female/other/prefer_not_to_say |
| medical_conditions | TEXT[] | Pre-existing conditions |
| allergies | TEXT[] | Known allergies |
| current_medications | TEXT[] | Current medications |
| notification_preferences | JSONB | Notification settings |
| language | TEXT | Preferred language |
| theme | TEXT | UI theme preference |
| share_data_for_research | BOOLEAN | Research consent |
| created_at | TIMESTAMPTZ | When created |
| updated_at | TIMESTAMPTZ | Last updated |

### View: `assessment_history`
Combines assessments and results for easy querying.

Returns all assessments with their results in one query.

---

## 🔒 Security Features

### Row Level Security (RLS)
All tables have RLS enabled. Users can only:
- ✅ View their own data
- ✅ Insert their own data
- ✅ Update their own data
- ✅ Delete their own data

### Storage Policies
Images are organized by user ID:
- Path structure: `{user_id}/{timestamp}.jpg`
- Users can only access their own images
- Images are private by default

### Automatic Profile Creation
When a user signs up:
1. Trigger `on_auth_user_created` fires
2. Automatically creates profile in `user_profiles`
3. Copies `full_name` from user metadata

---

## 🧪 Testing the Database

### Test 1: Create Assessment
```typescript
// In your app, run an assessment
// Check Supabase Dashboard → Table Editor → assessments
// You should see new row with status='analyzing'
```

### Test 2: View in Dashboard
1. Go to **Table Editor** in Supabase Dashboard
2. Select **assessments** table
3. You should see your test assessment
4. Check **image_url** - click to view uploaded image

### Test 3: Check RLS
Try this query in SQL Editor (should fail):
```sql
-- Try to view another user's data (should return empty)
SELECT * FROM assessments WHERE user_id != auth.uid();
```

### Test 4: View History
```typescript
// In your app, go to History screen
// Should show all your past assessments with results
```

---

## 📱 How It Works in the App

### 1. Create Assessment Flow
```
User fills form → Takes/uploads photo → Taps "Analyze"
    ↓
1. Upload image to Supabase Storage (skin-images bucket)
2. Create assessment record (status='analyzing')
3. Send to ML backend for analysis
4. Save analysis results to database
5. Update assessment status to 'completed'
6. Navigate to results screen
```

### 2. View History Flow
```
User taps History → Fetch from database
    ↓
1. Query assessment_history view
2. Returns all assessments with results
3. Display in chronological order
4. Tap to view details
```

### 3. Results Screen Flow
```
Results screen loads → Get assessment ID
    ↓
1. Query analysis_results by assessment_id
2. Display condition, confidence, recommendations
3. Show image from Supabase Storage
```

---

## 🔧 Database Service API

The app uses `services/database.ts` with these methods:

### Assessments
- `createAssessment()` - Upload image + create record
- `updateAssessmentStatus()` - Update status
- `getUserAssessments()` - Get user's assessments

### Results
- `saveAnalysisResult()` - Save ML prediction
- `getAnalysisResult()` - Get result by assessment ID

### History
- `getAssessmentHistory()` - Get combined view

### Profile
- `getUserProfile()` - Get extended profile
- `updateUserProfile()` - Update profile

### Stats
- `getUserStats()` - Get statistics (total, avg confidence, etc.)

---

## 🎯 What's Different Now

### Before (Without Database):
- ❌ Results stored only in AsyncStorage (lost on app clear)
- ❌ No history tracking
- ❌ No image storage
- ❌ No data persistence
- ❌ No analytics

### After (With Supabase):
- ✅ All data persists in cloud database
- ✅ Full assessment history
- ✅ Images stored securely in cloud
- ✅ Data accessible from any device
- ✅ User statistics and analytics
- ✅ Ability to share data with doctors
- ✅ Research data collection (with consent)

---

## 🚀 Next Steps

After database setup is complete:

1. **Test the flow:**
   - Sign up → Sign in → Create assessment → View history
   
2. **Verify data:**
   - Check Supabase Dashboard for new records
   - Verify images in Storage
   
3. **Monitor usage:**
   - Dashboard → Logs → View real-time activity
   - Dashboard → Database → Check table statistics

4. **Optional enhancements:**
   - Add more fields to user_profiles (allergies, medications)
   - Create analytics dashboard
   - Export assessment history as PDF
   - Share results with healthcare providers

---

## 🐛 Troubleshooting

### Issue: "Failed to create assessment"
- **Check:** User is authenticated
- **Check:** Supabase credentials in `lib/supabase.ts`
- **Check:** RLS policies are enabled

### Issue: "Image upload failed"
- **Check:** Storage bucket `skin-images` exists
- **Check:** Storage policies are set correctly
- **Check:** Image file size (max 50MB)

### Issue: "No results found"
- **Check:** Assessment was completed successfully
- **Check:** `analysis_results` table has data
- **Check:** Assessment ID is correct

### Issue: "RLS policy violation"
- **Check:** User is authenticated
- **Check:** user_id matches auth.uid()
- **Check:** Policies are created correctly

---

## ✅ Verification Checklist

- [ ] Storage bucket `skin-images` created
- [ ] SQL schema executed successfully
- [ ] 3 tables created (assessments, analysis_results, user_profiles)
- [ ] 1 view created (assessment_history)
- [ ] RLS enabled on all tables
- [ ] Storage policies created
- [ ] Triggers created and working
- [ ] Test assessment created successfully
- [ ] Image uploaded to storage
- [ ] Results saved to database
- [ ] History screen shows data
- [ ] User can view past assessments

---

## 🎉 Success!

Once all steps are complete, your Skin Disease Detector app will have:
- ✅ Full data persistence
- ✅ Cloud image storage
- ✅ Assessment history tracking
- ✅ User statistics
- ✅ Secure, scalable database
- ✅ Production-ready backend

**Your database is now ready to handle thousands of users and assessments!** 🚀
