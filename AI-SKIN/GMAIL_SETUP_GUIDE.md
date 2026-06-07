# 📧 QUICK EMAIL SETUP - 3 SIMPLE STEPS

## ⚡ Setup Gmail in 5 Minutes

### Step 1: Enable 2-Factor Authentication
1. Go to: https://myaccount.google.com/security
2. Click on "2-Step Verification"
3. Follow the setup wizard (use your phone number)
4. Complete verification

### Step 2: Generate App Password
1. Go to: https://myaccount.google.com/apppasswords
2. In "Select app" dropdown → Choose **"Mail"**
3. In "Select device" dropdown → Choose **"Other (Custom name)"**
4. Type: **"Skin Disease Detector"**
5. Click **"Generate"**
6. **COPY THE 16-CHARACTER PASSWORD** (looks like: `abcd efgh ijkl mnop`)

### Step 3: Update .env File
1. Open `backend/.env` file
2. Find this line:
   ```
   EMAIL_PASSWORD=YOUR_16_CHAR_APP_PASSWORD_HERE
   ```
3. Replace with your password (REMOVE SPACES):
   ```
   EMAIL_PASSWORD=abcdefghijklmnop
   ```
4. Save the file

### Step 4: Restart Backend
```bash
# Stop the server (Ctrl+C)
# Then restart:
cd backend
node server.js
```

## ✅ Test It!

1. Do an analysis in the app
2. Check your backend terminal - you should see:
   ```
   📧 Sending email report to: sanchit.borikar24@vit.edu
   ✅ Email sent successfully
   ```
3. Check your inbox (or spam folder)

## 🐛 Troubleshooting

### "Invalid login: Username and Password not accepted"
**Solution**: Make sure you're using the 16-character **App Password**, NOT your regular Gmail password

### "Email not configured"
**Solution**: Check that:
- EMAIL_USER is set to: `sanchit.borikar24@vit.edu`
- EMAIL_PASSWORD is NOT `YOUR_16_CHAR_APP_PASSWORD_HERE`
- You removed all spaces from the app password

### Still not working?
**Option 1**: Use a different email service
**Option 2**: View the full report in the app (already working!)

---

## 📝 Your Current Settings
```env
EMAIL_USER=sanchit.borikar24@vit.edu  ✅
EMAIL_PASSWORD=YOUR_16_CHAR_APP_PASSWORD_HERE  ❌ (needs to be updated)
```

**ONLY Step 2 and 3 are needed to make emails work!**
