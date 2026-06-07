# 🩺 AI-SKIN: A Smart System for Multi-Modal Skin Diagnosis

A full-stack, AI-powered mobile application that helps users identify potential skin conditions using computer vision, machine learning, and a multi-modal diagnostic approach.

## ✨ Overview

This application allows users to:
- **Capture or upload photos** of skin conditions for analysis.
- **Answer a series of symptom-related questions** to provide context for the diagnosis.
- **Receive an AI-powered analysis** identifying one of 47 possible skin diseases.
- **Get detailed care recommendations** and information about the potential condition.
- **Receive a summary report via email**, with an automatic follow-up after two days.
- **Track their assessment history** through a Supabase-powered backend.

## 🧩 Technology Stack

### Frontend (Mobile App)
- **React Native** with **Expo** and **TypeScript**
- **Expo Router** for file-based navigation
- **Expo Camera** & **ImagePicker** for photo capture and upload
- **Supabase** for user authentication and database interactions
- **Modern Dark UI** with a clean, user-friendly interface

### Backend (API Server)
- **Node.js** with **Express** for the REST API
- **Multer** for handling image uploads
- **Nodemailer** for sending email notifications and reports
- **Python** integration for running the machine learning inference script

### Machine Learning
- **PyTorch** for the deep learning model
- **Python** script for inference, preprocessing, and returning predictions
- A pre-trained model for classifying **47 distinct skin disease categories**

### Database
- **Supabase (PostgreSQL)** for user data, assessment history, and results storage

## 📁 Project Structure

```
AI-SKIN/
├── 📱 SkinDiseaseDetector/      # React Native mobile app (Expo)
│   ├── app/                  # App screens and navigation (Expo Router)
│   ├── components/           # Reusable UI components
│   ├── constants/            # Theme and style constants
│   ├── contexts/             # Authentication context
│   ├── lib/                  # Supabase client setup
│   └── package.json
│
├── 🖥️ backend/                  # Node.js + Python backend
│   ├── server.js             # Express API server
│   ├── inference.py          # Python ML inference script
│   ├── emailService.js       # Nodemailer email service
│   ├── supabaseUploader.js   # Service for uploading data to Supabase
│   ├── package.json
│   └── requirements.txt      # Python dependencies
│
├── 🧠 skin-model/                # Machine Learning model and training scripts
│   ├── best_model.pth        # The trained PyTorch model
│   ├── train_model.py        # Script for training the model
│   └── test_model.py         # Script for evaluating the model
│
├── ☁️ supabase/                 # Supabase database schema and migrations
│   ├── schema.sql            # Main database schema
│   └── ...                   # Other migration scripts
│
├── 📄 README.md                  # This file
└── 🚀 start.ps1                 # PowerShell script to start the backend server
```

## 🚀 Getting Started

Follow these instructions to set up and run the project on your local machine for development and testing purposes.

### Prerequisites

1.  **Node.js** (v18 or higher)
    -   Verify installation: `node --version`
2.  **Python** (v3.8 or higher) with `pip`
    -   Verify installation: `python --version`
3.  **Expo Go App** on your mobile device or an Android/iOS simulator.
4.  **Supabase Account**: You will need a Supabase project to connect the application to a database.

### Step 1: Backend Setup

The backend server handles API requests, image processing, and ML inference.

```powershell
# 1. Navigate to the backend directory
cd backend

# 2. Install Node.js dependencies
npm install

# 3. Install Python dependencies
pip install -r requirements.txt

# 4. Set up environment variables
# Create a .env file in the 'backend' directory and add your Supabase and email credentials.
# You can use the .env.example file as a template if one is provided.
# Your .env file should look like this:

SUPABASE_URL=your-supabase-project-url
SUPABASE_KEY=your-supabase-anon-key
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-gmail-app-password
```

### Step 2: Supabase Database Setup

The database schema needs to be set up in your Supabase project.

1.  Go to your Supabase project dashboard.
2.  Navigate to the **SQL Editor**.
3.  Open the `supabase/schema.sql` file from this repository.
4.  Copy its content and run it in the Supabase SQL Editor to create the necessary tables (`users`, `assessments`, `results`).

### Step 3: Frontend Setup

The frontend is a React Native application built with Expo.

```powershell
# 1. Navigate to the SkinDiseaseDetector directory
cd SkinDiseaseDetector

# 2. Install Node.js dependencies
npm install

# 3. Set up environment variables
# Create a .env file in the 'SkinDiseaseDetector' directory.
# Add your Supabase project URL and anon key.

EXPO_PUBLIC_SUPABASE_URL=your-supabase-project-url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

## 🏃‍♂️ Running the Application

### 1. Start the Backend Server

Open a terminal and run the provided PowerShell script to start the backend.

```powershell
# From the root directory 'AI-SKIN'
./start.ps1
```

The backend server will start, typically on `http://localhost:8000`.

### 2. Start the Frontend Application

Open a **new terminal** for the frontend.

```powershell
# Navigate to the frontend directory
cd SkinDiseaseDetector

# Start the Expo development server
npm start
```

This will open the Expo developer tools in your browser. You can now run the app:
-   **On a physical device**: Scan the QR code with the Expo Go app.
-   **On a simulator**: Click "Run on Android simulator" or "Run on iOS simulator".

You should now be able to register, log in, and use the app's features.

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
