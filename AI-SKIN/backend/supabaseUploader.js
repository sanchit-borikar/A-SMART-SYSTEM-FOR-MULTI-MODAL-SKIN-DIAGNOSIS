/**
 * ✨ GitHub Copilot Prompt ✨
 * Goal: Create an Express.js endpoint that handles user photo uploads and integrates with Supabase.
 * 
 * Requirements:
 * 1. Use `multer` to handle file uploads (photo of skin condition).
 * 2. Upload the file to Supabase Storage bucket named "skin-images" under path `${user_id}/${timestamp}.jpg`.
 * 3. Use Supabase Service Role key to authenticate the upload securely.
 * 4. Insert a record into the `assessments` table with:
 *      - user_id
 *      - image_path
 *      - status = 'pending'
 *      - created_at = now()
 * 5. Run a placeholder ML function `analyzeSkinCondition(imagePath)` that returns:
 *      {
 *          predicted_condition: string,
 *          confidence_score: number,
 *          recommendations: string[]
 *      }
 * 6. Insert that result into the `analysis_results` table linked by assessment_id.
 * 7. Create a signed URL (valid for 24 hours) for the uploaded image.
 * 8. Return JSON to the client:
 *      {
 *          success: true,
 *          assessment_id,
 *          signed_url,
 *          result: { predicted_condition, confidence_score, recommendations }
 *      }
 * 
 * 9. Use these environment variables:
 *      SUPABASE_URL
 *      SUPABASE_SERVICE_ROLE_KEY
 * 
 * 10. If any error occurs, respond with a 500 JSON error message.
 * 
 * 11. Export the Express router (for example, `/api/upload`).
 * 
 * 
 * ✅ Bonus: If Copilot can, generate helper functions:
 *      - uploadFileToSupabase(file, userId)
 *      - saveAssessment(userId, imagePath)
 *      - saveAnalysisResult(assessmentId, result)
 *      - createSignedUrl(path)
 * 
 * The output should be clean, commented, and production-ready.
 */


const express = require('express');
const multer = require('multer');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const router = express.Router();

// Initialize Supabase client with service role key (if configured)
let supabase = null;
if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
  supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
  console.log('✅ Supabase uploader initialized');
} else {
  console.log('⚠️ Supabase not configured for uploader - upload/history endpoints will be unavailable');
}

// Middleware to check if Supabase is configured
function requireSupabase(req, res, next) {
  if (!supabase) {
    return res.status(503).json({
      success: false,
      error: 'Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env'
    });
  }
  next();
}

// Configure multer for memory storage
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

/**
 * Placeholder ML function - Replace with actual ML model
 */
async function analyzeSkinCondition(imagePath) {
  return {
    predicted_condition: "Mild Eczema (Atopic Dermatitis)",
    confidence_score: 0.82,
    recommendations: [
      "Apply fragrance-free moisturizer twice daily",
      "Avoid hot showers and harsh soaps",
      "Wear breathable cotton clothing"
    ]
  };
}

/**
 * Upload file to Supabase Storage
 */
async function uploadFileToSupabase(file, userId) {
  try {
    const timestamp = Date.now();
    const filename = `${timestamp}.jpg`;
    const filePath = `${userId}/${filename}`;

    const { data, error } = await supabase.storage
      .from('skin-images')
      .upload(filePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false
      });

    if (error) throw error;

    return { filePath, error: null };
  } catch (error) {
    console.error('Upload to Supabase error:', error);
    return { filePath: null, error };
  }
}

/**
 * Save assessment record to database
 */
async function saveAssessment(userId, imagePath, bodyPart, duration, itchiness, notes) {
  try {
    const { data, error } = await supabase
      .from('assessments')
      .insert({
        user_id: userId,
        image_path: imagePath,
        body_part: bodyPart || 'Not specified',
        duration: duration || 'Not specified',
        itchiness: itchiness || 'Not specified',
        notes: notes || '',
        status: 'pending',
        created_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;

    return { data, error: null };
  } catch (error) {
    console.error('Save assessment error:', error);
    return { data: null, error };
  }
}

/**
 * Save analysis result to database
 */
async function saveAnalysisResult(assessmentId, userId, result) {
  try {
    const { data, error } = await supabase
      .from('analysis_results')
      .insert({
        assessment_id: assessmentId,
        user_id: userId,
        predicted_condition: result.predicted_condition,
        confidence_score: result.confidence_score,
        recommendations: result.recommendations,
        model_version: '1.0',
        created_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;

    // Update assessment status to completed
    await supabase
      .from('assessments')
      .update({ 
        status: 'completed',
        analyzed_at: new Date().toISOString()
      })
      .eq('id', assessmentId);

    return { data, error: null };
  } catch (error) {
    console.error('Save analysis result error:', error);
    return { data: null, error };
  }
}

/**
 * Create signed URL for image (valid for 24 hours)
 */
async function createSignedUrl(path) {
  try {
    const { data, error } = await supabase.storage
      .from('skin-images')
      .createSignedUrl(path, 86400); // 24 hours

    if (error) throw error;

    return { signedUrl: data.signedUrl, error: null };
  } catch (error) {
    console.error('Create signed URL error:', error);
    return { signedUrl: null, error };
  }
}

/**
 * POST /api/upload
 * Handle photo upload and skin condition analysis
 */
router.post('/upload', requireSupabase, upload.single('photo'), async (req, res) => {
  try {
    // Validate request
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No photo uploaded'
      });
    }

    const userId = req.body.user_id;
    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'user_id is required'
      });
    }

    // Get additional symptom data
    const bodyPart = req.body.body_part;
    const duration = req.body.duration;
    const itchiness = req.body.itchiness;
    const notes = req.body.notes;

    console.log('📸 Processing upload for user:', userId);

    // Step 1: Upload file to Supabase Storage
    const { filePath, error: uploadError } = await uploadFileToSupabase(req.file, userId);
    if (uploadError) {
      throw new Error(`Upload failed: ${uploadError.message}`);
    }

    console.log('✅ File uploaded to:', filePath);

    // Step 2: Save assessment record
    const { data: assessment, error: assessmentError } = await saveAssessment(
      userId, 
      filePath,
      bodyPart,
      duration,
      itchiness,
      notes
    );
    if (assessmentError) {
      throw new Error(`Assessment save failed: ${assessmentError.message}`);
    }

    console.log('✅ Assessment created with ID:', assessment.id);

    // Step 3: Run ML analysis (placeholder)
    const analysisResult = await analyzeSkinCondition(filePath);
    console.log('🧠 Analysis complete:', analysisResult.predicted_condition);

    // Step 4: Save analysis result
    const { error: resultError } = await saveAnalysisResult(
      assessment.id,
      userId,
      analysisResult
    );
    if (resultError) {
      throw new Error(`Result save failed: ${resultError.message}`);
    }

    console.log('✅ Analysis result saved');

    // Step 5: Create signed URL
    const { signedUrl, error: urlError } = await createSignedUrl(filePath);
    if (urlError) {
      throw new Error(`Signed URL creation failed: ${urlError.message}`);
    }

    // Step 6: Return success response
    res.json({
      success: true,
      assessment_id: assessment.id,
      signed_url: signedUrl,
      result: {
        predicted_condition: analysisResult.predicted_condition,
        confidence_score: analysisResult.confidence_score,
        recommendations: analysisResult.recommendations
      }
    });

  } catch (error) {
    console.error('❌ Upload endpoint error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Internal server error'
    });
  }
});

/**
 * GET /api/assessment/:id
 * Get assessment details by ID
 */
router.get('/assessment/:id', requireSupabase, async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('assessment_history')
      .select('*')
      .eq('assessment_id', id)
      .single();

    if (error) throw error;

    res.json({
      success: true,
      data
    });

  } catch (error) {
    console.error('Get assessment error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to get assessment'
    });
  }
});

/**
 * GET /api/history/:userId
 * Get user's assessment history
 */
router.get('/history/:userId', requireSupabase, async (req, res) => {
  try {
    const { userId } = req.params;

    const { data, error } = await supabase
      .from('assessment_history')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) throw error;

    res.json({
      success: true,
      data
    });

  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to get history'
    });
  }
});

module.exports = router;
