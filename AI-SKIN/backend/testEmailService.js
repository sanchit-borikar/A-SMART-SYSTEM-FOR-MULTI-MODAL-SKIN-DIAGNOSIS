/**
 * Test Email Service (No Gmail Required!)
 * Uses Ethereal Email - fake SMTP for testing
 * Emails won't actually be delivered, but you can view them online
 */

const nodemailer = require('nodemailer');

async function createTestEmailService() {
  // Create a test account on Ethereal
  const testAccount = await nodemailer.createTestAccount();
  
  console.log('📧 Test Email Account Created:');
  console.log('   User:', testAccount.user);
  console.log('   Pass:', testAccount.pass);
  
  const transporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });
  
  return { transporter, testAccount };
}

async function sendTestEmail(userData, analysisData, geminiData) {
  const { transporter, testAccount } = await createTestEmailService();
  
  const htmlContent = `
    <h1>🔬 Test Email - Skin Analysis Report</h1>
    <p><strong>Disease:</strong> ${analysisData.label}</p>
    <p><strong>Confidence:</strong> ${(analysisData.confidence * 100).toFixed(1)}%</p>
    
    <h2>Home Remedies (from Gemini):</h2>
    <ul>
      ${geminiData.homeRemedies.map(r => `<li>${r}</li>`).join('')}
    </ul>
    
    <h2>Precautions:</h2>
    <ul>
      ${geminiData.precautions.map(p => `<li>${p}</li>`).join('')}
    </ul>
  `;
  
  const info = await transporter.sendMail({
    from: '"Skin Disease Detector" <test@example.com>',
    to: userData.email,
    subject: '🔬 Test - Your Skin Analysis Report',
    html: htmlContent,
  });
  
  console.log('✅ Test email sent!');
  console.log('📧 Preview URL: ' + nodemailer.getTestMessageUrl(info));
  console.log('\n👉 Open this URL in your browser to see the email!\n');
  
  return {
    success: true,
    messageId: info.messageId,
    previewUrl: nodemailer.getTestMessageUrl(info)
  };
}

module.exports = { sendTestEmail };
