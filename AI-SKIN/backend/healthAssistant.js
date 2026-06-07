/**
 * Health Assistant Service
 * Using Gemini 2.5 Flash
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');

// Gemini API Key
const GEMINI_API_KEY = 'AIzaSyBr14VMueEtZnjIP37NKdW3Zpc6x4iJHj0';

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

// System instruction for the health assistant
const SYSTEM_INSTRUCTION = `You are a friendly and knowledgeable Health Assistant specializing in skin conditions and dermatology. 

Your responsibilities:
1. Provide helpful information about skin diseases and conditions
2. Offer general health advice and home care tips
3. Answer questions about symptoms, treatments, and prevention
4. Guide users on when to seek professional medical help
5. Be empathetic and supportive

Important guidelines:
- You are an AI assistant, not a replacement for professional medical advice
- For serious conditions, advise consulting a dermatologist
- Provide evidence-based information
- Keep responses clear, concise, and easy to understand
- Never diagnose or prescribe medications
- Be conversational and friendly

Keep responses under 250 words unless detailed explanation is requested.`;

/**
 * Chat with health assistant
 * @param {string} userMessage - User's question
 * @param {Array} chatHistory - Previous conversation history
 * @returns {Promise<object>} - Response from assistant
 */
async function chatWithHealthAssistant(userMessage, chatHistory = []) {
  try {
    console.log('💬 Health Assistant Query:', userMessage.substring(0, 100));

    // Initialize the model with system instruction
    const model = genAI.getGenerativeModel({ 
      model: 'gemini-2.5-flash',
      systemInstruction: SYSTEM_INSTRUCTION
    });

    // Process chat history - remove initial assistant greeting if present
    let processedHistory = chatHistory;
    if (chatHistory.length > 0 && chatHistory[0].role === 'assistant') {
      processedHistory = chatHistory.slice(1);
    }

    // Convert to Gemini format
    const geminiHistory = processedHistory.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }]
    }));

    // Create chat session with history
    const chat = model.startChat({
      history: geminiHistory,
    });

    // Send user message and get response
    const result = await chat.sendMessage(userMessage);
    const response = result.response;
    const responseText = response.text();

    console.log('✅ Health Assistant Response generated');

    return {
      success: true,
      response: responseText,
      timestamp: new Date().toISOString()
    };

  } catch (error) {
    console.error('❌ Health Assistant Error:', error.message);
    
    return {
      success: false,
      error: error.message,
      response: "I apologize, but I'm experiencing technical difficulties. Please try again in a moment, or consult with a healthcare professional for immediate concerns."
    };
  }
}

/**
 * Get health tips for a specific condition
 * @param {string} condition - Skin condition name
 * @returns {Promise<object>} - Health tips
 */
async function getHealthTips(condition) {
  try {
    const model = genAI.getGenerativeModel({ 
      model: 'gemini-2.5-flash'
    });

    const prompt = `Provide 5 practical health tips for managing ${condition}. 
    Return only a JSON array of strings, nothing else.
    Example format: ["Tip 1 text here", "Tip 2 text here", "Tip 3 text here", "Tip 4 text here", "Tip 5 text here"]
    Each tip should be under 50 words.`;

    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    // Extract JSON array from response
    const jsonMatch = text.match(/\[[\s\S]*?\]/);
    if (jsonMatch) {
      const tips = JSON.parse(jsonMatch[0]);
      return { success: true, tips };
    }

    // Fallback tips if parsing fails
    return { 
      success: false, 
      error: 'Could not parse response',
      tips: [
        'Keep the affected area clean and dry',
        'Avoid scratching or picking at the skin',
        'Use gentle, fragrance-free products',
        'Stay hydrated and maintain a balanced diet',
        'Consult a dermatologist for persistent issues'
      ]
    };

  } catch (error) {
    console.error('❌ Health Tips Error:', error.message);
    
    // Return default tips on error
    return {
      success: false,
      error: error.message,
      tips: [
        'Keep the affected area clean and dry',
        'Avoid harsh chemicals and irritants',
        'Monitor for changes or worsening symptoms',
        'Maintain proper hygiene',
        'Seek professional medical advice if needed'
      ]
    };
  }
}

module.exports = {
  chatWithHealthAssistant,
  getHealthTips
};
