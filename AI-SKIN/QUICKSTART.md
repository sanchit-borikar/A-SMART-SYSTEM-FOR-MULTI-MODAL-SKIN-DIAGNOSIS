# 🚀 QUICK START GUIDE

## Three Simple Steps to Run the App

### 1️⃣ Configure Your IP Address (REQUIRED)

Find your computer's IP address:
```powershell
ipconfig
```

Look for "IPv4 Address" (e.g., 192.168.1.100)

Then edit this file:
**SkinDiseaseDetector/utils/api.ts**

Change line 7:
```typescript
const BACKEND_IP = '192.168.1.100'; // <-- PUT YOUR IP HERE
```

### 2️⃣ Start Backend Server

Open PowerShell terminal:
```powershell
cd "d:\Skin disease detector app\backend"
node server.js
```

Keep this terminal open!

### 3️⃣ Start Mobile App

Open a NEW PowerShell terminal:
```powershell
cd "d:\Skin disease detector app\SkinDiseaseDetector"
npx expo start
```

Scan the QR code with Expo Go app on your phone!

---

## 📧 Optional: Configure Email

To receive diagnosis reports via email:

1. Create file: `backend/.env`
2. Add your Gmail credentials:
   ```
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASSWORD=your-app-password
   ```
3. Generate app password: https://myaccount.google.com/apppasswords

---

## ✅ Test It Works

1. Accept disclaimer
2. Enter your name and email
3. Tap "Start Diagnosis"
4. Answer questions
5. Upload/take a photo
6. Get results!

---

## ❌ Troubleshooting

**"Failed to connect to server"**
- ✓ Backend terminal shows "Server listening"?
- ✓ IP address correct in api.ts?
- ✓ Phone and computer on same Wi-Fi?

**"Python script exited"**
- App will use dummy predictions (that's OK for testing!)
- Install Python packages: `pip install numpy pillow tensorflow`

**"Email not sending"**
- That's OK! Results still show in the app
- Configure .env file if you want emails

---

## 🎯 Ready to Deploy?

Read the full **README.md** for:
- Production deployment
- Adding your ML model
- Customization guide
- API documentation

---

**Need Help?** Check README.md for detailed troubleshooting!
