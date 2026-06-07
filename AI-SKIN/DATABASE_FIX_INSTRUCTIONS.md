# 🔧 CRITICAL: Database Setup Instructions

## 🚨 CURRENT STATUS

The app is now working **WITHOUT** database integration (temporarily disabled).

**Why?** 
- Supabase Storage bucket and RLS policies are not set up yet
- Error: "new row violates row-level security policy"

**What works now:**
- ✅ Authentication (Sign in/Sign up)
- ✅ Assessment submission
- ✅ ML Analysis via backend
- ✅ Email notifications  
- ✅ Results display
- ❌ Database storage (disabled)
- ❌ History screen (won't show data)
- ❌ Cloud image storage (disabled)

---

## ⚡ QUICK FIX - 3 Steps

### Step 1: Go to Supabase Dashboard
Open: https://supabase.com/dashboard/project/tgwbghkdkwxxtsrpdkmf

### Step 2: Run SQL Setup
1. Click **SQL Editor** (left sidebar)
2. Click **"New query"**
3. Copy ENTIRE content from: `supabase/quick-setup.sql`
4. Paste into editor
5. Click **"Run"** (or press Ctrl+Enter)
6. Wait for "Success. No rows returned" message

### Step 3: Enable Database in App
1. Open `app/assessment.tsx`
2. Find this comment: `// TEMPORARILY DISABLED DATABASE`
3. **UNCOMMENT** the database code blocks (remove `/*` and `*/`)
4. **COMMENT OUT** the AsyncStorage fallback line
5. Save file
6. Reload app

---

## 📋 What the SQL Script Does

1. ✅ Creates storage bucket `skin-images`
2. ✅ Sets up storage policies (allow authenticated users)
3. ✅ Creates 3 tables: `assessments`, `analysis_results`, `user_profiles`
4. ✅ Creates indexes for fast queries
5. ✅ Creates `assessment_history` view
6. ✅ Enables Row Level Security (RLS)
7. ✅ Creates RLS policies (users see only their data)
8. ✅ Creates triggers (auto-create profiles, auto-update timestamps)

---

## 🧪 Testing After Setup

### Test 1: Verify SQL Ran Successfully
In Supabase Dashboard:
- Go to **Table Editor** → Should see 3 tables
- Go to **Storage** → Should see `skin-images` bucket
- Go to **Database** → **Policies** → Should see policies listed

### Test 2: Test in App
1. Reload your app (press `r` in Expo terminal)
2. Create new assessment
3. Upload photo
4. Submit
5. Should see: "✅ Assessment created with ID: ..."
6. Should get results without errors

### Test 3: Verify Database Storage
In Supabase Dashboard:
- Go to **Table Editor** → `assessments`
- Should see your new assessment
- Go to **Storage** → `skin-images`
- Should see uploaded photo in your user folder
- Go to **Table Editor** → `analysis_results`
- Should see analysis result

---

## 🐛 Troubleshooting

### Still getting RLS error after SQL?
**Solution 1: Check authentication**
```typescript
// In app, check if user is authenticated
const { data: { user } } = await supabase.auth.getUser();
console.log('User ID:', user?.id); // Must have a value
```

**Solution 2: Verify policies**
Run in SQL Editor:
```sql
SELECT * FROM pg_policies WHERE schemaname = 'public';
SELECT * FROM pg_policies WHERE schemaname = 'storage';
```
Should see 10+ policies listed.

**Solution 3: Check bucket exists**
Run in SQL Editor:
```sql
SELECT * FROM storage.buckets WHERE id = 'skin-images';
```
Should return 1 row.

### "Bucket not found" error?
The bucket wasn't created. Run this separately:
```sql
INSERT INTO storage.buckets (id, name, public)
VALUES ('skin-images', 'skin-images', false)
ON CONFLICT (id) DO NOTHING;
```

### Database timeout or connection error?
- Check internet connection
- Verify Supabase project is not paused
- Check `lib/supabase.ts` has correct URL and anon key

---

## 🎯 What to Uncomment in assessment.tsx

Find these lines and **remove the `/*` and `*/`**:

```typescript
// Line ~95 - Uncomment this block:
/*
const { data: assessment, error: dbError } = await db.createAssessment(
  symptoms,
  imageUri
);
...
*/

// Line ~120 - Uncomment this block:
/*
const { error: resultError } = await db.saveAnalysisResult(...);
...
*/
```

And **comment out** this line:
```typescript
// Line ~145 - Comment this out:
await AsyncStorage.setItem('lastAnalysisResult', JSON.stringify(response.prediction));
```

---

## ✅ Verification Checklist

- [ ] Ran `quick-setup.sql` in Supabase SQL Editor
- [ ] Saw "Success" message
- [ ] Checked Table Editor - see 3 tables
- [ ] Checked Storage - see `skin-images` bucket
- [ ] Uncommented database code in assessment.tsx
- [ ] Reloaded app
- [ ] Created test assessment
- [ ] No RLS errors
- [ ] Data appears in Supabase tables
- [ ] Image appears in Storage
- [ ] History screen shows assessment

---

## 📝 Summary

**Current state:** App works but doesn't save to database  
**Next step:** Run SQL in Supabase Dashboard  
**Final step:** Uncomment database code in assessment.tsx  
**Result:** Full cloud storage + database persistence! 🚀

**Time to fix:** ~2 minutes

---

## 🎉 After Setup Complete

Once database is working, you'll have:
- ✅ All assessments stored in cloud
- ✅ Images stored securely in Supabase Storage
- ✅ Full assessment history
- ✅ Data accessible from any device
- ✅ Never lose your data
- ✅ Share results with doctors (future feature)

**The app is currently working fine without database. Complete the setup when ready!**
