/**
 * API Utility Module
 * Handles all HTTP communication with the backend server
 */

// IMPORTANT: Replace this with your local machine's IP address
// Find your IP: On Windows run 'ipconfig' in cmd, look for IPv4 Address
// Example: '192.168.1.100' or '10.0.0.5'
const BACKEND_IP = '192.168.1.80'; // <-- Your current machine IP
const BACKEND_PORT = '4000';
const API_BASE_URL = `http://${BACKEND_IP}:${BACKEND_PORT}/api`;

export interface SymptomsData {
  itchiness: string;
  duration: string;
  bodyPart: string;
  notes: string;
  email: string;
}

export interface PredictionResult {
  label: string;
  confidence: number;
  recommendations: string[];
  symptoms_analyzed?: boolean;
  geminiRecommendations?: {
    homeRemedies: string[];
    precautions: string[];
    dietaryAdvice: {
      foodsToEat: string[];
      foodsToAvoid: string[];
    };
    warningSignsSeekDoctor: string[];
    dailyCareRoutine: string[];
  };
}

export interface AnalysisResponse {
  success: boolean;
  prediction: PredictionResult;
  message?: string;
  error?: string;
}

/**
 * Analyze skin image with symptoms
 * Sends multipart/form-data to backend
 */
export async function analyzeSkinCondition(
  imageUri: string,
  symptoms: SymptomsData
): Promise<AnalysisResponse> {
  try {
    const formData = new FormData();
    
    // Add image to form data
    const filename = imageUri.split('/').pop() || 'photo.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : 'image/jpeg';
    
    formData.append('photo', {
      uri: imageUri,
      name: filename,
      type: type,
    } as any);
    
    // Add symptoms as JSON string
    formData.append('symptoms', JSON.stringify(symptoms));
    
    // Add email separately for easier parsing
    formData.append('email', symptoms.email);
    
    console.log('📤 Sending request to:', `${API_BASE_URL}/analyze`);
    console.log('📸 Image URI:', imageUri);
    console.log('📝 Symptoms:', symptoms);
    
    const response = await fetch(`${API_BASE_URL}/analyze`, {
      method: 'POST',
      body: formData,
      headers: {
        'Accept': 'application/json',
        // Note: Don't set Content-Type header, fetch will set it automatically with boundary
      },
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }
    
    const data: AnalysisResponse = await response.json();
    console.log('✅ Analysis response:', data);
    
    return data;
    
  } catch (error) {
    console.error('❌ API Error:', error);
    throw error;
  }
}

/**
 * Health check endpoint
 * Tests if backend server is reachable
 */
export async function checkBackendHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Backend health:', data);
      return true;
    }
    return false;
  } catch (error) {
    console.error('❌ Backend health check failed:', error);
    return false;
  }
}

// Export API base URL for reference
export { API_BASE_URL };
