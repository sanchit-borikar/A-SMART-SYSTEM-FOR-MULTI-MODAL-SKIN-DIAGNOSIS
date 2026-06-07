# 📧 Email Setup Guide for Skin Disease Detector

## Overview
The app now sends comprehensive analysis reports to users via email, including:
- ✅ ML-detected disease with confidence score
- ✅ Personalized home remedies (from Gemini AI)
- ✅ Precautionary measures
- ✅ Dietary recommendations
- ✅ Daily care routine
- ✅ Warning signs to see a doctor

---

## 🔧 Gmail Setup Instructions

### Step 1: Enable 2-Factor Authentication
1. Go to your Google Account: https://myaccount.google.com
2. Click on **Security** (left sidebar)
3. Under "Signing in to Google", enable **2-Step Verification**
4. Follow the setup process

### Step 2: Generate App Password
1. Go to: https://myaccount.google.com/apppasswords
2. Select app: **Mail**
3. Select device: **Other (Custom name)** → Enter "Skin Disease Detector"
4. Click **Generate**
5. Copy the **16-character password** (it will look like: `abcd efgh ijkl mnop`)

### Step 3: Configure .env File
Open `backend/.env` and update:

```env
EMAIL_USER=your-actual-email@gmail.com
EMAIL_PASSWORD=abcdefghijklmnop
```

**Important:** 
- Remove spaces from the app password
- Don't use your regular Gmail password - use the 16-character app password

---

## 🧪 Testing Email Functionality

### Test 1: Check Email Configuration
Run this in backend directory:
```bash
node -e "console.log(require('dotenv').config()); console.log('EMAIL_USER:', process.env.EMAIL_USER)"
```

### Test 2: Send Test Email
Create a file `test-email.js` in backend:

```javascript
const { sendAnalysisEmail } = require('./emailService');

const testData = {
  email: 'test-recipient@example.com',
  itchiness: 'Severe',
  duration: '< 1 week',
  bodyPart: 'Face',
  notes: 'Test analysis'
};

const testAnalysis = {
  label: 'Acne vulgaris',
  confidence: 0.95,
  recommendations: [
    'Keep face clean',
    'Avoid touching',
    'Use gentle cleanser'
  ]
};

sendAnalysisEmail(testData, testAnalysis)
  .then(result => console.log('✅ Success:', result))
  .catch(error => console.error('❌ Error:', error));
```

Run: `node test-email.js`

---

## 🤖 Gemini API Integration

### How It Works:
1. **ML Model** detects the disease (e.g., "Acne vulgaris")
2. **Gemini Pro API** is called with:
   - Disease name
   - Patient symptoms
   - Request for home remedies and precautions
3. **Gemini generates** personalized advice in JSON format
4. **Email** is composed with both ML results and Gemini recommendations
5. **User receives** comprehensive report

### Gemini API Key (Already Configured):
```
AIzaSyDQ72IyJPJxowDyFsKx2NZRXG3yLRfjxrY
```

**Note:** Gemini is ONLY used for generating home remedies and care advice, NOT for disease detection.

---

## 📋 Email Report Contents

### 1. Diagnosis Section
- Disease name (from ML)
- Confidence percentage
- Your reported symptoms

### 2. Initial Recommendations
- From ML model's built-in recommendations

### 3. Home Remedies (Gemini AI)
- 5-7 practical, safe home treatments
- Personalized based on detected disease

### 4. Precautionary Measures (Gemini AI)
- 5-7 important precautions
- Prevent condition from worsening

### 5. Dietary Recommendations (Gemini AI)
- Foods to eat (healing foods)
- Foods to avoid (may worsen condition)

### 6. Daily Care Routine (Gemini AI)
- Step-by-step care instructions
- Easy to follow daily routine

### 7. Warning Signs (Gemini AI)
- When to see a doctor immediately
- Red flags to watch for

---

## 🔒 Security Notes

1. **Never commit .env file** to Git
2. **Use app passwords**, not regular passwords
3. **Gemini API key** is included but consider using environment variables in production
4. **Email credentials** should be kept secure

---

## 🚀 Start the Backend

```bash
cd backend
node server.js
```

You should see:
```
🚀 Skin Disease Detector Backend is running!
📡 Server listening on http://0.0.0.0:4000
📧 Email configured for: your-email@gmail.com
```

---

## ✅ Expected Flow

1. User uploads image and symptoms
2. **ML model** analyzes → detects disease
3. **Gemini API** generates home remedies
4. **Email** sent to user with comprehensive report
5. User receives beautiful HTML email with all info
6. **Follow-up email** sent after 48 hours (already implemented)

---

## 🐛 Troubleshooting

### Issue: "Invalid login credentials"
**Solution:** Make sure you're using App Password, not regular password

### Issue: "Gemini API error"
**Solution:** Check internet connection and API key validity

### Issue: "Email not received"
**Solution:** 
- Check spam folder
- Verify EMAIL_USER in .env is correct
- Test with different email address

### Issue: "Failed to parse Gemini response"
**Solution:** The fallback generic advice will be used automatically

---

## 📞 Support

If emails aren't working:
1. Check .env configuration
2. Verify Gmail app password is correct
3. Test with the test script above
4. Check backend console logs for errors

---

## 🎉 That's It!

Your app now sends comprehensive, AI-powered analysis reports to users! 🚀
