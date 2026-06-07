/**
 * Test script for email service with Gemini integration
 * Run: node test-email.js
 */

const { sendAnalysisEmail, getHomeRemediesFromGemini } = require('./emailService');

console.log('🧪 Testing Email Service with Gemini Integration...\n');

// Test data
const userData = {
  email: 'sanchit.borikar24@vit.edu', // Use your actual email for testing
  itchiness: 'Severe',
  duration: '< 1 week',
  bodyPart: 'Face',
  notes: 'Red and full of black heads'
};

const analysisData = {
  label: 'Acne vulgaris',
  confidence: 0.9954878687858582,
  recommendations: [
    'Cleanse face twice daily with gentle cleanser',
    'Avoid touching or picking at affected areas',
    'Use non-comedogenic skincare products',
    'Consider topical treatments with benzoyl peroxide or salicylic acid',
    'Consult dermatologist for persistent cases'
  ]
};

console.log('📋 Test Data:');
console.log('User Email:', userData.email);
console.log('Detected Disease:', analysisData.label);
console.log('Confidence:', (analysisData.confidence * 100).toFixed(1) + '%');
console.log('\n⏳ Starting test...\n');

// Test Gemini API first
console.log('1️⃣ Testing Gemini API...');
getHomeRemediesFromGemini(analysisData.label, userData)
  .then(geminiData => {
    console.log('✅ Gemini API Response:');
    console.log('   - Home Remedies:', geminiData.homeRemedies.length, 'items');
    console.log('   - Precautions:', geminiData.precautions.length, 'items');
    console.log('   - Dietary Advice: Foods to eat/avoid');
    console.log('   - Warning Signs:', geminiData.warningSignsSeekDoctor.length, 'items');
    console.log('   - Daily Care Routine:', geminiData.dailyCareRoutine.length, 'steps');
    console.log('\n2️⃣ Sending Email...');
    
    // Test full email sending
    return sendAnalysisEmail(userData, analysisData);
  })
  .then(result => {
    if (result.success) {
      console.log('✅ Email Sent Successfully!');
      console.log('   Message ID:', result.messageId);
      console.log('\n🎉 All tests passed!');
      console.log('\n📧 Check your inbox:', userData.email);
      console.log('   (Check spam folder if not in inbox)\n');
    } else {
      console.error('❌ Email Failed:', result.error);
      console.log('\n⚠️ Possible issues:');
      console.log('   1. Check EMAIL_USER and EMAIL_PASSWORD in .env');
      console.log('   2. Make sure you\'re using Gmail App Password (not regular password)');
      console.log('   3. Enable 2FA and generate app password at: https://myaccount.google.com/apppasswords');
    }
  })
  .catch(error => {
    console.error('❌ Test Failed:', error.message);
    console.log('\n🔍 Troubleshooting:');
    console.log('   - Check .env file configuration');
    console.log('   - Verify Gemini API key is valid');
    console.log('   - Ensure internet connection');
    console.log('   - Check backend/EMAIL_SETUP.md for setup instructions');
  });
