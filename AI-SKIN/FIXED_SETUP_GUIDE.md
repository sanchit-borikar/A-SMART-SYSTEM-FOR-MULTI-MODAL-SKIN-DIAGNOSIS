# 🔧 Database Setup Instructions - FIXED

## The Error You Got
**Error**: `column "user_id" does not exist`  
**Cause**: Storage policies were using wrong column names

## ✅ SOLUTION: Two-Step Setup

---

## Step 1: Run the Simple SQL Script (2 minutes)

1. **Go to Supabase Dashboard**
   - Visit: https://supabase.com/dashboard/project/tgwbghkdkwxxtsrpdkmf
   - Click **"SQL Editor"** in the left sidebar
   - Click **"New Query"** button

2. **Copy and Paste the SQL**
   - Open file: `d:\Skin disease detector app\supabase\simple-setup.sql`
   - Copy ALL the content (Ctrl+A, Ctrl+C)
   - Paste into the SQL Editor

3. **Run the Script**
   - Click the **"Run"** button (or press Ctrl+Enter)
   - Wait for "Success. No rows returned" message
   - ✅ Tables are now created!

---

## Step 2: Configure Storage Bucket (1 minute)

Since storage policies are tricky with SQL, let's use the UI:

### Option A: Simple Public Access (Quick & Easy)

1. **Go to Storage**
   - Click **"Storage"** in left sidebar
   - You should see `skin-images` bucket

2. **Make it Public** (easiest for testing)
   - Click on `skin-images` bucket
   - Click the **⚙️ Settings** icon (top right)
   - Toggle **"Public bucket"** to ON
   - Click **"Save"**
   - ✅ Done! Everyone can upload/view (fine for testing)

### Option B: Authenticated Only (More Secure)

1. **Go to Storage Policies**
   - Click **"Storage"** → **"Policies"**
   - Select `skin-images` bucket

2. **Add Policy for INSERT**
   - Click **"New Policy"**
   - Template: **"Allow authenticated users to upload"**
   - Click **"Review"**
   - Click **"Save policy"**

3. **Add Policy for SELECT**
   - Click **"New Policy"** again
   - Template: **"Allow authenticated users to read"**
   - Click **"Review"**
   - Click **"Save policy"**

4. **Add Policy for DELETE**
   - Click **"New Policy"** again
   - Template: **"Allow authenticated users to delete"**
   - Click **"Review"**
   - Click **"Save policy"**
   - ✅ Done! Only logged-in users can access

---

## Step 3: Verify Setup

1. **Check Tables**
   - Go to **"Table Editor"**
   - Should see 3 tables:
     - ✅ `assessments`
     - ✅ `analysis_results`
     - ✅ `user_profiles`

2. **Check Storage**
   - Go to **"Storage"**
   - Should see:
     - ✅ `skin-images` bucket (with green checkmark if public)

3. **Reload Your App**
   - Go to Expo terminal
   - Press **`r`** to reload
   - Or close and reopen the app

---

## Step 4: Test It

1. **Open the app**
2. **Sign in** with your account
3. **Start a new assessment**
4. **Upload a photo**
5. **Submit**

### What You'll See in Console:
```
📊 Creating assessment in database...
✅ Assessment created with ID: abc-123-def...
💾 Saving analysis results to database...
✅ Analysis results saved successfully
```

### Check Supabase Dashboard:
- **Table Editor** → `assessments` → You should see your record!
- **Storage** → `skin-images` → You should see your uploaded image!

---

## Troubleshooting

### "Still getting errors after running SQL"
- Make sure you ran the **`simple-setup.sql`** file (not `quick-setup.sql`)
- Check for any red error messages in SQL Editor
- If you see "already exists" errors, that's OK - it means tables exist

### "Image upload fails"
- Make sure you did **Step 2** (Storage configuration)
- Easiest: Just make bucket public (Option A)
- Check console for specific error message

### "History screen is empty"
- Create an assessment first!
- Check Table Editor → `assessments` to see if record exists
- Make sure you're logged in with the same account

### "Auth error when uploading"
- Sign out and sign in again
- Clear app data/cache
- Make sure storage policies are set (Step 2)

---

## What Each Step Does

**Step 1 (SQL)**: Creates the database tables and policies
- ✅ 3 tables for storing assessments, results, profiles
- ✅ Row-level security (users only see their own data)
- ✅ Automatic user profile creation on signup
- ✅ Storage bucket creation

**Step 2 (Storage UI)**: Allows file uploads to work
- ✅ Either public (anyone can upload) - easy
- ✅ Or authenticated only (secure) - recommended

**Step 3 (Verify)**: Makes sure everything is ready
- ✅ Confirms tables exist
- ✅ Confirms bucket is configured
- ✅ Reloads app with new setup

---

## Quick Recap

1. ✅ Run `simple-setup.sql` in Supabase SQL Editor
2. ✅ Make `skin-images` bucket public OR add policies via UI
3. ✅ Reload app (press `r` in Expo terminal)
4. ✅ Test by creating an assessment

That's it! Your database is now fully working! 🎉
