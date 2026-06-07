/**
 * Email Service with Gemini API Integration
 * Sends detailed analysis reports to users
 * Uses Gemini 2.5 Flash to generate personalized home remedies and precautions
 */

const nodemailer = require('nodemailer');
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

// Gemini API Configuration
const GEMINI_API_KEY = 'AIzaSyBr14VMueEtZnjIP37NKdW3Zpc6x4iJHj0';
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

/**
 * Get home remedies and precautions from Gemini API
 * @param {string} diseaseName - Name of the detected disease
 * @param {object} symptoms - User's symptoms data
 * @returns {Promise<object>} - Home remedies, precautions, and dietary advice
 */
async function getHomeRemediesFromGemini(diseaseName, symptoms) {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `You are a medical advisor. A patient has been diagnosed with "${diseaseName}" through ML analysis.

Patient Symptoms:
- Itchiness: ${symptoms.itchiness || 'Not specified'}
- Duration: ${symptoms.duration || 'Not specified'}
- Body Part: ${symptoms.bodyPart || 'Not specified'}
- Additional Notes: ${symptoms.notes || 'None'}

Please provide:
1. **Home Remedies** (5-7 practical, safe home treatments)
2. **Precautionary Measures** (5-7 important precautions to prevent worsening)
3. **Dietary Recommendations** (Foods to eat and avoid)
4. **When to See a Doctor** (Warning signs that require immediate medical attention)
5. **Daily Care Routine** (Step-by-step routine for managing the condition)

Format your response as JSON with the following structure:
{
  "homeRemedies": ["remedy1", "remedy2", ...],
  "precautions": ["precaution1", "precaution2", ...],
  "dietaryAdvice": {
    "foodsToEat": ["food1", "food2", ...],
    "foodsToAvoid": ["food1", "food2", ...]
  },
  "warningSignsSeekDoctor": ["sign1", "sign2", ...],
  "dailyCareRoutine": ["step1", "step2", ...]
}

Important: Provide practical, evidence-based advice. Be specific and actionable.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Extract JSON from response (Gemini might include markdown formatting)
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const geminiData = JSON.parse(jsonMatch[0]);
      console.log('✅ Gemini API response received successfully');
      return geminiData;
    }

    throw new Error('Invalid JSON response from Gemini');
  } catch (error) {
    console.error('❌ Gemini API Error:', error.message);
    
    // Fallback generic advice if Gemini fails
    return {
      homeRemedies: [
        'Keep the affected area clean and dry',
        'Apply cold compress to reduce inflammation',
        'Avoid scratching or touching the affected area',
        'Use gentle, fragrance-free products',
        'Stay hydrated and maintain good hygiene'
      ],
      precautions: [
        'Avoid harsh chemicals and irritants',
        'Wear loose, breathable clothing',
        'Protect from direct sunlight',
        'Maintain proper hygiene',
        'Monitor for any changes or worsening'
      ],
      dietaryAdvice: {
        foodsToEat: ['Fresh fruits', 'Vegetables', 'Water', 'Omega-3 rich foods'],
        foodsToAvoid: ['Processed foods', 'Excessive sugar', 'Spicy foods']
      },
      warningSignsSeekDoctor: [
        'Severe pain or discomfort',
        'Signs of infection (pus, fever)',
        'Rapid spreading',
        'No improvement after 2 weeks'
      ],
      dailyCareRoutine: [
        'Cleanse gently twice daily',
        'Apply prescribed medications',
        'Moisturize if needed',
        'Avoid irritants'
      ]
    };
  }
}

/**
 * Create HTML email template
 */
function createEmailTemplate(userData, analysisData, geminiData) {
  const { email, bodyPart, itchiness, duration, notes } = userData;
  const { label, confidence, recommendations } = analysisData;
  const confidencePercent = (confidence * 100).toFixed(1);

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 800px;
      margin: 0 auto;
      padding: 20px;
      background-color: #f4f4f4;
    }
    .container {
      background-color: white;
      border-radius: 10px;
      padding: 30px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }
    .header {
      background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%);
      color: white;
      padding: 30px;
      border-radius: 10px 10px 0 0;
      margin: -30px -30px 30px -30px;
      text-align: center;
    }
    .header h1 {
      margin: 0;
      font-size: 28px;
    }
    .diagnosis-box {
      background-color: #e0f2fe;
      border-left: 4px solid #06b6d4;
      padding: 20px;
      margin: 20px 0;
      border-radius: 5px;
    }
    .diagnosis-box h2 {
      margin-top: 0;
      color: #0891b2;
    }
    .confidence {
      font-size: 24px;
      font-weight: bold;
      color: #0891b2;
    }
    .section {
      margin: 30px 0;
    }
    .section h3 {
      color: #0891b2;
      border-bottom: 2px solid #06b6d4;
      padding-bottom: 10px;
      margin-bottom: 15px;
    }
    ul {
      padding-left: 20px;
    }
    li {
      margin: 8px 0;
      line-height: 1.6;
    }
    .symptoms-table {
      width: 100%;
      border-collapse: collapse;
      margin: 15px 0;
    }
    .symptoms-table td {
      padding: 10px;
      border: 1px solid #ddd;
    }
    .symptoms-table td:first-child {
      font-weight: bold;
      background-color: #f0f9ff;
      width: 30%;
    }
    .warning {
      background-color: #fef2f2;
      border-left: 4px solid #ef4444;
      padding: 15px;
      margin: 20px 0;
      border-radius: 5px;
    }
    .warning h4 {
      color: #dc2626;
      margin-top: 0;
    }
    .footer {
      text-align: center;
      margin-top: 40px;
      padding-top: 20px;
      border-top: 2px solid #e5e7eb;
      color: #6b7280;
      font-size: 14px;
    }
    .dietary-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      margin: 15px 0;
    }
    .dietary-box {
      padding: 15px;
      border-radius: 5px;
    }
    .dietary-box.eat {
      background-color: #f0fdf4;
      border: 2px solid #22c55e;
    }
    .dietary-box.avoid {
      background-color: #fef2f2;
      border: 2px solid #ef4444;
    }
    .emoji {
      font-size: 20px;
      margin-right: 5px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🔬 Skin Disease Analysis Report</h1>
      <p>AI-Powered Diagnosis & Personalized Care Plan</p>
    </div>

    <div class="diagnosis-box">
      <h2>📋 AI Analysis Result</h2>
      <p><strong>Detected Condition:</strong> <span style="font-size: 20px; color: #0891b2;">${label}</span></p>
      <p><strong>Model Confidence:</strong> <span class="confidence">${confidencePercent}%</span></p>
      <p style="color: #6b7280; margin-top: 15px; font-size: 12px;">
        <em>This is the AI model's (EfficientNet-B2) prediction confidence score, not a medical accuracy guarantee. 
        This analysis provides preliminary suggestions based on machine learning, NOT medical diagnoses.</em>
      </p>
    </div>

    <div class="section">
      <h3>📊 Your Reported Symptoms</h3>
      <table class="symptoms-table">
        <tr>
          <td>🔴 Itchiness Level</td>
          <td>${itchiness}</td>
        </tr>
        <tr>
          <td>⏱️ Duration</td>
          <td>${duration}</td>
        </tr>
        <tr>
          <td>👤 Affected Body Part</td>
          <td>${bodyPart}</td>
        </tr>
        ${notes ? `
        <tr>
          <td>📝 Additional Notes</td>
          <td>${notes}</td>
        </tr>
        ` : ''}
      </table>
    </div>

    <div class="section">
      <h3>💊 Initial Recommendations</h3>
      <ul>
        ${recommendations.map(rec => `<li>${rec}</li>`).join('')}
      </ul>
    </div>

    <div class="section">
      <h3>🏠 Home Remedies (Powered by AI)</h3>
      <p style="color: #6b7280; font-style: italic; margin-bottom: 15px;">
        These personalized remedies were generated specifically for your condition using Google Gemini AI.
      </p>
      <ul>
        ${geminiData.homeRemedies.map(remedy => `<li><span class="emoji">✅</span>${remedy}</li>`).join('')}
      </ul>
    </div>

    <div class="section">
      <h3>⚠️ Precautionary Measures</h3>
      <ul>
        ${geminiData.precautions.map(precaution => `<li><span class="emoji">🛡️</span>${precaution}</li>`).join('')}
      </ul>
    </div>

    <div class="section">
      <h3>🍎 Dietary Recommendations</h3>
      <div class="dietary-grid">
        <div class="dietary-box eat">
          <h4 style="color: #16a34a; margin-top: 0;">✅ Foods to Eat</h4>
          <ul style="margin: 0; padding-left: 20px;">
            ${geminiData.dietaryAdvice.foodsToEat.map(food => `<li>${food}</li>`).join('')}
          </ul>
        </div>
        <div class="dietary-box avoid">
          <h4 style="color: #dc2626; margin-top: 0;">❌ Foods to Avoid</h4>
          <ul style="margin: 0; padding-left: 20px;">
            ${geminiData.dietaryAdvice.foodsToAvoid.map(food => `<li>${food}</li>`).join('')}
          </ul>
        </div>
      </div>
    </div>

    <div class="section">
      <h3>📅 Daily Care Routine</h3>
      <ol>
        ${geminiData.dailyCareRoutine.map(step => `<li>${step}</li>`).join('')}
      </ol>
    </div>

    <div class="warning">
      <h4>🚨 When to See a Doctor Immediately</h4>
      <ul style="margin: 10px 0;">
        ${geminiData.warningSignsSeekDoctor.map(sign => `<li>${sign}</li>`).join('')}
      </ul>
      <p style="margin-bottom: 0;">
        <strong>If you experience any of these symptoms, please consult a dermatologist immediately.</strong>
      </p>
    </div>

    <div class="footer">
      <p><strong>📱 Skin Disease Detector App</strong></p>
      <p>This report was generated on ${new Date().toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })}</p>
      <p style="font-size: 12px; color: #9ca3af; margin-top: 15px;">
        ⚠️ <strong>Disclaimer:</strong> This analysis is for informational purposes only and should not replace professional medical advice. 
        Always consult with a qualified healthcare provider for proper diagnosis and treatment.
      </p>
    </div>
  </div>
</body>
</html>
  `;
}

/**
 * Send email with analysis report
 */
async function sendAnalysisEmail(userData, analysisData) {
  try {
    console.log('📧 Preparing to send email to:', userData.email);

    // Get personalized advice from Gemini
    console.log('🤖 Fetching personalized advice from Gemini AI...');
    const geminiData = await getHomeRemediesFromGemini(analysisData.label, userData);

    // Configure email transporter (using Gmail - you'll need to configure this)
    // For production, use your email service credentials
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER || 'your-email@gmail.com',
        pass: process.env.EMAIL_PASSWORD || 'your-app-password'
      }
    });

    // Create email HTML
    const htmlContent = createEmailTemplate(userData, analysisData, geminiData);

    // Email options
    const mailOptions = {
      from: `"Skin Disease Detector 🔬" <${process.env.EMAIL_USER || 'your-email@gmail.com'}>`,
      to: userData.email,
      subject: `🔬 Your Skin Analysis Report - ${analysisData.label} Detected`,
      html: htmlContent
    };

    // Send email
    console.log('📤 Sending email...');
    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Email sent successfully:', info.messageId);

    return {
      success: true,
      messageId: info.messageId,
      geminiData: geminiData
    };
  } catch (error) {
    console.error('❌ Email sending error:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

module.exports = {
  sendAnalysisEmail,
  getHomeRemediesFromGemini
};
