# 🩺 Skin Disease Detector App

A full-stack AI-powered mobile application that helps users identify potential skin conditions using computer vision and machine learning.

## 📱 Overview

This application allows users to:
- Upload or capture photos of skin conditions
- Answer symptom-related questions
- Get AI-powered analysis of 47 possible skin diseases
- Receive care recommendations via email
- Get automatic follow-up emails after 2 days

## 🧩 Technology Stack

### Frontend (Mobile App)
- **React Native** with **Expo** and **TypeScript**
- **Expo Router** for navigation
- **Expo Camera** & **ImagePicker** for photo capture/upload
- **AsyncStorage** for local data persistence
- Modern dark UI design

### Backend (API Server)
- **Node.js** + **Express**
- **Multer** for image upload handling
- **Nodemailer** for email notifications
- **Python** integration for ML inference

### Machine Learning
- **Python** inference script
- Supports **TensorFlow/Keras** and **PyTorch** models
- Pre-trained model for 47 skin disease classifications

## 📁 Project Structure

```
d:\Skin disease detector app\
├── SkinDiseaseDetector/          # React Native mobile app (Expo)
│   ├── app/                      # App screens (Expo Router)
│   │   ├── index.tsx             # Splash screen
│   │   ├── disclaimer.tsx        # Medical disclaimer
│   │   ├── signup.tsx            # User registration
│   │   ├── dashboard.tsx         # Main dashboard
│   │   ├── assessment.tsx        # Symptom questions + photo upload
│   │   ├── results.tsx           # Analysis results display
│   │   └── profile.tsx           # User profile
│   ├── utils/
│   │   └── api.ts                # Backend API communication
│   └── package.json
│
└── backend/                      # Node.js + Python backend
    ├── server.js                 # Express API server
    ├── inference.py              # Python ML inference script
    ├── package.json
    ├── uploads/                  # Temporary image uploads (auto-created)
    └── models/
        └── my_model/             # Place your trained model here
```

## 🚀 Setup Instructions

### Prerequisites

1. **Node.js** (v18 or higher)
   - Download: https://nodejs.org/
   - Verify: `node --version`

2. **Python** (v3.8 or higher)
   - Download: https://www.python.org/
   - Verify: `python --version`

3. **Git** (optional, for version control)

### Step 1: Backend Setup

```powershell
# Navigate to backend directory
cd "d:\Skin disease detector app\backend"

# Dependencies are already installed, but if needed:
npm install

# Install Python dependencies
pip install numpy pillow tensorflow
# OR for PyTorch: pip install numpy pillow torch torchvision
```

### Step 2: Configure Email (Important!)

The backend sends diagnosis reports via email. You need to configure SMTP settings:

1. Copy the example env file:
   ```powershell
   copy .env.example .env
   ```

2. Edit `.env` file and add your Gmail credentials:
   ```
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASSWORD=your-app-password
   ```

3. **Generate Gmail App Password** (required for Gmail):
   - Go to: https://myaccount.google.com/apppasswords
   - Select "Mail" and "Windows Computer"
   - Copy the 16-character password
   - Paste it into `.env` as `EMAIL_PASSWORD`

### Step 3: Add Your ML Model (Optional)

If you have a trained model:

1. Place your model files in `backend/models/my_model/`:
   - TensorFlow: `saved_model.pb` + `variables/`
   - Keras: `model.h5`
   - PyTorch: `model.pth`

2. If no model is present, the app will generate **dummy predictions** for testing.

### Step 4: Mobile App Setup

```powershell
# Navigate to mobile app directory
cd "d:\Skin disease detector app\SkinDiseaseDetector"

# Dependencies are already installed, but if needed:
npm install
```

### Step 5: Configure Backend IP Address (Critical!)

The mobile app needs to know your computer's IP address to connect to the backend:

1. Find your IP address:
   ```powershell
   ipconfig
   ```
   Look for "IPv4 Address" under your active network adapter (e.g., `192.168.1.100`)

2. Edit `SkinDiseaseDetector/utils/api.ts`:
   ```typescript
   const BACKEND_IP = '192.168.1.100'; // <-- Change this to YOUR IP
   ```

3. **Important:** Your phone and computer must be on the **same Wi-Fi network**!

## 🎯 Running the Application

### Terminal 1: Start Backend Server

```powershell
cd "d:\Skin disease detector app\backend"
node server.js
```

You should see:
```
🚀 Skin Disease Detector Backend is running!
📡 Server listening on http://0.0.0.0:4000
```

### Terminal 2: Start Mobile App

```powershell
cd "d:\Skin disease detector app\SkinDiseaseDetector"
npx expo start
```

You should see a QR code and menu options.

### Terminal 3 (Optional): Test Backend Health

```powershell
curl http://localhost:4000/api/health
```

Expected response: `{"status":"ok","message":"Backend server is running"}`

## 📱 Running on Your Phone

### Option 1: Expo Go App (Recommended)

1. Install **Expo Go** app on your phone:
   - iOS: https://apps.apple.com/app/expo-go/id982107779
   - Android: https://play.google.com/store/apps/details?id=host.exp.exponent

2. Scan the QR code from the terminal with:
   - iOS: Camera app
   - Android: Expo Go app

3. The app will load on your phone!

### Option 2: Android Emulator (Windows)

```powershell
# Make sure Android Studio is installed with an AVD
npx expo start --android
```

### Option 3: Web Browser (Limited functionality)

```powershell
npx expo start --web
```

**Note:** Camera features won't work in web mode.

## 🧪 Testing the App

1. **First Launch**: Accept the medical disclaimer
2. **Signup**: Enter your name and email (stored locally)
3. **Dashboard**: Tap "Start Diagnosis"
4. **Assessment**:
   - Answer symptom questions (itchiness, duration, body part)
   - Add notes (optional)
   - Tap "Next: Add Photo"
5. **Photo Upload**:
   - Take a photo with camera OR
   - Choose from gallery
6. **Analysis**: Tap "Analyze Now"
7. **Results**: View diagnosis, confidence score, and recommendations
8. **Email**: Check your email for the detailed report

## 📧 Email Features

### Immediate Report Email
- Sent right after analysis completes
- Contains:
  - Detected condition
  - Confidence percentage
  - Care recommendations
  - Medical disclaimer

### Follow-up Email (48 hours later)
- Automatic follow-up after 2 days
- Asks about symptom improvement
- Reminds user to consult a doctor if needed

## 🐛 Troubleshooting

### "Failed to connect to server" Error

1. **Check backend is running**:
   ```powershell
   curl http://localhost:4000/api/health
   ```

2. **Verify IP address** in `utils/api.ts` matches your computer's IP

3. **Ensure same Wi-Fi network** for phone and computer

4. **Check Windows Firewall**:
   - Allow Node.js through firewall
   - Allow port 4000 inbound connections

### "Cannot find module '@react-native-async-storage/async-storage'"

```powershell
cd "d:\Skin disease detector app\SkinDiseaseDetector"
npx expo install @react-native-async-storage/async-storage
```

### "Python script exited with code 1"

1. **Check Python is in PATH**:
   ```powershell
   python --version
   ```

2. **Install Python dependencies**:
   ```powershell
   pip install numpy pillow tensorflow
   ```

3. **Check `inference.py` has correct Python path** (line 1):
   ```python
   #!/usr/bin/env python3
   ```

### Email not sending

1. **Verify Gmail App Password** in `.env` file
2. **Enable "Less secure app access"** (if using old Gmail)
3. **Check email logs** in backend terminal
4. **Try a different email provider** (configure in `server.js`)

## 🔧 Customization

### Adding More Disease Classes

Edit `backend/inference.py`:
```python
DISEASE_CLASSES = [
    "Your Disease 1",
    "Your Disease 2",
    # ... add up to 47 diseases
]
```

### Changing UI Colors

Edit color constants in screen files (e.g., `app/dashboard.tsx`):
```typescript
backgroundColor: '#07070a',  // Dark background
color: '#06b6d4',           // Cyan accent
color: '#9aa0a6',           // Gray text
```

### Modifying Email Templates

Edit `backend/server.js`, functions:
- `sendDiagnosisEmail()` - Immediate report
- `sendFollowUpEmail()` - Follow-up after 2 days

## 📊 API Endpoints

### POST `/api/analyze`
Analyzes skin image with symptoms

**Request:**
- `Content-Type: multipart/form-data`
- Fields:
  - `photo`: Image file (JPEG/PNG)
  - `symptoms`: JSON string with symptom data
  - `email`: User email address

**Response:**
```json
{
  "success": true,
  "prediction": {
    "label": "Atopic Dermatitis",
    "confidence": 0.82,
    "recommendations": [
      "Apply fragrance-free moisturizer twice daily",
      "Avoid harsh soaps and hot showers"
    ]
  },
  "message": "Analysis complete. Check your email for detailed report."
}
```

### GET `/api/health`
Health check endpoint

**Response:**
```json
{
  "status": "ok",
  "message": "Backend server is running"
}
```

## 🛡️ Security Considerations

- User data stored locally (AsyncStorage) - not sent to external servers
- Images temporarily stored, deleted after 10 minutes
- Email credentials in `.env` file (never commit to git!)
- Add `.env` to `.gitignore`
- HTTPS recommended for production deployment

## 📜 Medical Disclaimer

⚠️ **This app provides preliminary suggestions, NOT medical diagnoses.**

Always consult a qualified healthcare professional for proper diagnosis and treatment. Do not use this app as a substitute for professional medical advice, diagnosis, or treatment.

## 🚢 Production Deployment

### Backend (Node.js API)
- Deploy to: Heroku, AWS EC2, DigitalOcean, Railway
- Use environment variables for sensitive data
- Enable HTTPS/SSL
- Set up production email service (SendGrid, Mailgun)

### Mobile App
- Build with: `eas build`
- Publish to: Apple App Store, Google Play Store
- Update backend URL to production endpoint

### ML Model
- Host on cloud storage (AWS S3, Google Cloud Storage)
- Use model versioning
- Implement model caching for faster inference

## 📝 Next Steps / Enhancements

- [ ] Add user authentication (Firebase, Auth0)
- [ ] Store analysis history in database
- [ ] Implement in-app chat with health assistant
- [ ] Add multi-language support
- [ ] Integrate telemedicine booking
- [ ] Add skin cancer risk calculator
- [ ] Implement push notifications
- [ ] Add social sharing features

## 🤝 Contributing

This is a personal project. Feel free to fork and customize for your needs!

## 📄 License

MIT License - See LICENSE file for details

## 👨‍💻 Support

For issues or questions:
1. Check the troubleshooting section above
2. Review backend/server logs for errors
3. Test API endpoints with curl/Postman
4. Verify Python environment and dependencies

---

**Built with ❤️ for better skin health**

Last updated: November 2025
