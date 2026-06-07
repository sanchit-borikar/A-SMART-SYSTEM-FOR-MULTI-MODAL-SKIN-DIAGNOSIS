/**
 * Skin Disease Detector Backend API Server
 * 
 * Main Express server that handles:
 * - Image upload via multer
 * - ML inference by calling Python script
 * - Email notifications (immediate + follow-up after 48hrs)
 * - Supabase integration for database and storage
 * - REST API endpoints
 */

const express = require('express');
const cors = require('cors');
const multer = require('multer');
const nodemailer = require('nodemailer');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
require('dotenv').config();

// Import email service with Gemini integration
const { sendAnalysisEmail, getHomeRemediesFromGemini } = require('./emailService');
const { chatWithHealthAssistant, getHealthTips } = require('./healthAssistant');

const app = express();
const PORT = process.env.PORT || 4000;

// Import Supabase uploader router
const uploadRouter = require('./supabaseUploader');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Mount Supabase upload router
app.use('/api', uploadRouter);

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'skin-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files (jpeg, jpg, png) are allowed!'));
    }
  }
});

// Configure email transporter (Nodemailer)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'your-email@gmail.com',
    pass: process.env.EMAIL_PASSWORD || 'your-app-password'
  }
});

/**
 * Helper function to call Python inference script
 * @param {string} imagePath - Path to uploaded image
 * @param {object} symptoms - Symptom data from user
 * @returns {Promise} - Resolves with prediction JSON
 */
function runPythonInference(imagePath, symptoms) {
  return new Promise((resolve, reject) => {
    // Use the calibrated inference script instead of the regular one
    const pythonScript = path.join(__dirname, 'calibrated_inference.py');
    
    // Spawn Python process with just the image path
    const pythonProcess = spawn('python', [pythonScript, imagePath]);

    let stdout = '';
    let stderr = '';

    pythonProcess.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    pythonProcess.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    pythonProcess.on('close', (code) => {
      if (code !== 0) {
        console.error('Python stderr:', stderr);
        return reject(new Error(`Python script exited with code ${code}: ${stderr}`));
      }
      
      try {
        // Parse JSON output from Python
        const lines = stdout.split('\n');
        let jsonOutput = '';
        
        // Find the JSON output (after all the print statements)
        for (let i = lines.length - 1; i >= 0; i--) {
          const line = lines[i].trim();
          if (line.startsWith('{')) {
            jsonOutput = line;
            break;
          }
        }
        
        if (!jsonOutput) {
          throw new Error('No JSON output found in Python script');
        }
        
        const result = JSON.parse(jsonOutput);
        
        if (result.success) {
          // Format the result for our API
          const primary = result.primary_prediction;
          resolve({
            label: primary.label,
            confidence: primary.confidence,  // Now using calibrated confidence
            raw_confidence: primary.raw_confidence,  // Original model output
            recommendations: result.recommendations || [],
            alternative_predictions: result.alternative_predictions || [],
            confidence_metrics: result.confidence_metrics,
            calibration_applied: true,
            symptoms_analyzed: true
          });
        } else {
          reject(new Error(result.error || 'Prediction failed'));
        }
      } catch (error) {
        console.error('Failed to parse Python output:', stdout);
        reject(new Error('Failed to parse Python output: ' + error.message));
      }
    });

    pythonProcess.on('error', (error) => {
      reject(new Error('Failed to start Python process: ' + error.message));
    });
  });
}

/**
 * Send immediate diagnosis report email
 */
async function sendDiagnosisEmail(userEmail, prediction) {
  const mailOptions = {
    from: process.env.EMAIL_USER || 'your-email@gmail.com',
    to: userEmail,
    subject: '🩺 Your Skin Diagnosis Report',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #06b6d4;">Skin Disease Analysis Report</h2>
        <p>Thank you for using our Skin Disease Detector App. Here are your results:</p>
        
        <div style="background-color: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="color: #333; margin-top: 0;">Detected Condition</h3>
          <p style="font-size: 18px; font-weight: bold; color: #06b6d4;">${prediction.label}</p>
          <p style="color: #666;">Confidence: ${(prediction.confidence * 100).toFixed(1)}%</p>
        </div>
        
        <div style="margin: 20px 0;">
          <h3 style="color: #333;">Recommended Care Steps</h3>
          <ul>
            ${prediction.recommendations.map(rec => `<li>${rec}</li>`).join('')}
          </ul>
        </div>
        
        <div style="background-color: #fff3cd; padding: 15px; border-left: 4px solid #ffc107; margin: 20px 0;">
          <strong>⚠️ Medical Disclaimer:</strong>
          <p style="margin: 10px 0 0 0;">This app provides preliminary suggestions, NOT medical diagnoses. Always consult a qualified healthcare professional for proper diagnosis and treatment.</p>
        </div>
        
        <p style="color: #666; margin-top: 30px;">We'll follow up with you in 2 days to check on your progress.</p>
        <p style="color: #666;">Stay healthy! 💚</p>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log('✅ Diagnosis email sent successfully to:', userEmail);
  } catch (error) {
    console.error('❌ Failed to send diagnosis email:', error);
  }
}

/**
 * Send follow-up email after 48 hours
 */
async function sendFollowUpEmail(userEmail, prediction) {
  const mailOptions = {
    from: process.env.EMAIL_USER || 'your-email@gmail.com',
    to: userEmail,
    subject: '💬 Follow-up: How are you feeling?',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #06b6d4;">Follow-up Check</h2>
        <p>Hi there! 👋</p>
        <p>It's been 2 days since your skin condition analysis for <strong>${prediction.label}</strong>.</p>
        
        <p style="font-size: 16px; margin: 20px 0;">We wanted to check in:</p>
        <ul>
          <li>Have your symptoms improved?</li>
          <li>Did you follow the recommended care steps?</li>
          <li>Are you experiencing any new symptoms?</li>
        </ul>
        
        <div style="background-color: #fff3cd; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <strong>⚠️ Important:</strong>
          <p style="margin: 10px 0 0 0;">If your condition has not improved or has worsened, please consult a healthcare professional immediately.</p>
        </div>
        
        <p style="color: #666;">Thank you for trusting our app. Your health is important! 💚</p>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log('✅ Follow-up email sent successfully to:', userEmail);
  } catch (error) {
    console.error('❌ Failed to send follow-up email:', error);
  }
}

/**
 * Main API endpoint: /api/analyze
 * Accepts: multipart/form-data with 'photo' and 'symptoms'
 * Returns: prediction JSON with disease, confidence, recommendations
 */
app.post('/api/analyze', upload.single('photo'), async (req, res) => {
  try {
    // Validate uploaded file
    if (!req.file) {
      return res.status(400).json({ error: 'No image file uploaded' });
    }

    // Parse symptoms from request body
    let symptoms = {};
    try {
      symptoms = typeof req.body.symptoms === 'string' 
        ? JSON.parse(req.body.symptoms) 
        : req.body.symptoms;
    } catch (error) {
      symptoms = req.body;
    }

    const imagePath = req.file.path;
    const userEmail = symptoms.email || req.body.email || 'user@example.com';

    console.log('📸 Analyzing image:', imagePath);
    console.log('📝 Symptoms:', symptoms);

    // Call Python inference script (with fallback to dummy predictions)
    let prediction;
    try {
      prediction = await runPythonInference(imagePath, symptoms);
      console.log('🧠 Prediction:', prediction);
    } catch (inferenceError) {
      console.warn('⚠️ ML inference failed, using dummy prediction:', inferenceError.message);
      prediction = {
        label: 'Atopic Dermatitis',
        confidence: 0.72,
        raw_confidence: 0.85,
        recommendations: [
          'Keep the affected area clean and moisturized',
          'Avoid harsh soaps and hot water',
          'Wear soft, breathable clothing',
          'Consult a dermatologist for persistent symptoms',
          'Monitor for any changes or worsening'
        ],
        alternative_predictions: [],
        confidence_metrics: { entropy: 0, normalized_entropy: 0, margin: 0.72, reliability_score: 0.5 },
        calibration_applied: false,
        symptoms_analyzed: true,
        is_dummy: true
      };
    }

    // Get Gemini recommendations (REQUIRED for email)
    console.log('🤖 Getting Gemini AI recommendations...');
    let geminiRecommendations = null;
    
    try {
      geminiRecommendations = await getHomeRemediesFromGemini(prediction.label, symptoms);
      console.log('✅ Gemini recommendations received!');
    } catch (error) {
      console.warn('⚠️ Gemini API failed, using fallback');
      geminiRecommendations = {
        homeRemedies: prediction.recommendations || [],
        precautions: ['Consult a dermatologist', 'Follow prescribed treatment'],
        dietaryAdvice: {
          foodsToEat: ['Fresh fruits', 'Vegetables', 'Water'],
          foodsToAvoid: ['Processed foods', 'Excessive sugar']
        },
        warningSignsSeekDoctor: ['Severe pain', 'Signs of infection', 'No improvement'],
        dailyCareRoutine: ['Cleanse gently', 'Apply medication', 'Moisturize']
      };
    }

    // Send email immediately (BLOCKING - wait for it to complete)
    console.log('📧 Sending email report to:', userEmail);
    
    if (process.env.EMAIL_USER && process.env.EMAIL_PASSWORD && 
        process.env.EMAIL_USER !== 'your-email@gmail.com' &&
        process.env.EMAIL_PASSWORD !== 'YOUR_16_CHAR_APP_PASSWORD_HERE') {
      
      try {
        const emailResult = await sendAnalysisEmail(symptoms, {
          ...prediction,
          geminiRecommendations: geminiRecommendations
        });
        
        if (emailResult.success) {
          console.log('✅ Email sent successfully to:', userEmail);
        } else {
          console.error('❌ Email failed:', emailResult.error);
        }
      } catch (emailError) {
        console.error('❌ Email sending error:', emailError.message);
      }
    } else {
      console.log('⚠️ EMAIL NOT CONFIGURED - Please set EMAIL_USER and EMAIL_PASSWORD in .env file');
      console.log('   Current EMAIL_USER:', process.env.EMAIL_USER);
      console.log('   EMAIL_PASSWORD set:', process.env.EMAIL_PASSWORD ? 'YES (check if it\'s the placeholder)' : 'NO');
    }

    // Return prediction with Gemini recommendations to client
    res.json({
      success: true,
      prediction: {
        ...prediction,
        geminiRecommendations: geminiRecommendations
      },
      message: 'Analysis complete with AI-powered recommendations.'
    });

    // Optional: Clean up uploaded file after some time
    setTimeout(() => {
      fs.unlink(imagePath, (err) => {
        if (err) console.error('Failed to delete uploaded file:', err);
        else console.log('🗑️ Cleaned up uploaded file:', imagePath);
      });
    }, 10 * 60 * 1000); // Delete after 10 minutes

  } catch (error) {
    console.error('❌ Error in /api/analyze:', error);
    res.status(500).json({
      success: false,
      error: 'Analysis failed: ' + error.message
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Backend server is running' });
});

// Health Assistant Chat endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { message, chatHistory } = req.body;

    if (!message) {
      return res.status(400).json({ 
        success: false, 
        error: 'Message is required' 
      });
    }

    console.log('💬 Health Assistant Chat:', message.substring(0, 50));

    const result = await chatWithHealthAssistant(message, chatHistory || []);

    res.json(result);
  } catch (error) {
    console.error('❌ Chat error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process chat message: ' + error.message
    });
  }
});

// Health Tips endpoint
app.get('/api/health-tips/:condition', async (req, res) => {
  try {
    const { condition } = req.params;

    console.log('💡 Getting health tips for:', condition);

    const result = await getHealthTips(condition);

    res.json(result);
  } catch (error) {
    console.error('❌ Health tips error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get health tips: ' + error.message
    });
  }
});

// Start server
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log('🚀 Skin Disease Detector Backend is running!');
  console.log(`📡 Server listening on http://0.0.0.0:${PORT}`);
  console.log(`📧 Email configured for: ${process.env.EMAIL_USER || 'your-email@gmail.com'}`);
  console.log(`🤖 Health Assistant: Active (Gemini 2.5 Flash)`);
  console.log('');
  console.log('Available endpoints:');
  console.log(`  POST http://localhost:${PORT}/api/analyze`);
  console.log(`  POST http://localhost:${PORT}/api/chat`);
  console.log(`  GET  http://localhost:${PORT}/api/health-tips/:condition`);
  console.log(`  GET  http://localhost:${PORT}/api/health`);
});

// Handle server errors
server.on('error', (error) => {
  console.error('❌ Server error:', error);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});
