"""
Calibrated Model Inference
Applies temperature scaling and confidence calibration to provide more realistic scores
"""

import torch
import torch.nn as nn
import numpy as np
from ml_inference import (
    SkinDiseaseModel, DISEASE_CLASSES, DISEASE_FULL_NAMES, 
    MODEL_PATH, IMAGE_SIZE, DEVICE, preprocess_image, generate_recommendations
)

# Global model variable
model = None
temperature = 2.5  # Temperature scaling parameter to calibrate confidence

def load_model():
    """Load the trained model"""
    global model
    
    if model is not None:
        return model
    
    # Initialize model
    num_classes = len(DISEASE_CLASSES)
    model = SkinDiseaseModel(num_classes)
    
    # Load weights
    try:
        state_dict = torch.load(MODEL_PATH, map_location=DEVICE)
        model.load_state_dict(state_dict)
        model = model.to(DEVICE)
        model.eval()
        return model
    except Exception as e:
        raise

def apply_temperature_scaling(logits, temperature=2.5):
    """
    Apply temperature scaling to calibrate predictions
    Higher temperature = lower confidence, more spread out probabilities
    
    Args:
        logits: Raw model outputs (before sigmoid)
        temperature: Scaling factor (>1 reduces confidence)
    
    Returns:
        Calibrated probabilities
    """
    # Convert probabilities back to logits (inverse sigmoid)
    # p = 1 / (1 + exp(-logit))
    # logit = log(p / (1 - p))
    
    # Avoid numerical issues
    logits = np.clip(logits, 1e-7, 1 - 1e-7)
    raw_logits = np.log(logits / (1 - logits))
    
    # Apply temperature scaling
    scaled_logits = raw_logits / temperature
    
    # Convert back to probabilities
    calibrated_probs = 1 / (1 + np.exp(-scaled_logits))
    
    return calibrated_probs

def calculate_confidence_metrics(probabilities):
    """
    Calculate additional confidence metrics for better assessment
    
    Returns:
        dict with calibrated confidence, entropy, and reliability score
    """
    # Shannon entropy (uncertainty measure)
    # High entropy = high uncertainty, Low entropy = confident
    probs_safe = np.clip(probabilities, 1e-10, 1)
    entropy = -np.sum(probs_safe * np.log(probs_safe))
    max_entropy = np.log(len(probabilities))
    normalized_entropy = entropy / max_entropy  # 0 (certain) to 1 (uniform)
    
    # Top prediction margin
    sorted_probs = np.sort(probabilities)[::-1]
    if len(sorted_probs) > 1:
        margin = sorted_probs[0] - sorted_probs[1]
    else:
        margin = sorted_probs[0]
    
    # Reliability score (inverse of entropy, considering margin)
    reliability = (1 - normalized_entropy) * margin
    
    return {
        'entropy': float(entropy),
        'normalized_entropy': float(normalized_entropy),
        'margin': float(margin),
        'reliability_score': float(reliability)
    }

def predict_calibrated(image_path, top_k=3, threshold=0.3):
    """
    Predict with calibrated confidence scores
    
    Args:
        image_path: Path to the image file
        top_k: Number of top predictions to return
        threshold: Minimum confidence threshold for predictions
    
    Returns:
        dict: Prediction results with calibrated confidence
    """
    try:
        # Load model if not already loaded
        if model is None:
            load_model()
        
        # Preprocess image
        image_tensor = preprocess_image(image_path)
        
        # Make prediction
        with torch.no_grad():
            outputs = model(image_tensor)
            raw_probabilities = outputs.cpu().numpy()[0]
        
        # Apply temperature scaling for calibration
        calibrated_probabilities = apply_temperature_scaling(
            raw_probabilities, 
            temperature=temperature
        )
        
        # Calculate confidence metrics
        confidence_metrics = calculate_confidence_metrics(calibrated_probabilities)
        
        # Get top predictions
        top_indices = np.argsort(calibrated_probabilities)[::-1][:top_k]
        
        # Filter by threshold and format results
        predictions = []
        for idx in top_indices:
            confidence = float(calibrated_probabilities[idx])
            raw_confidence = float(raw_probabilities[idx])
            
            if confidence >= threshold:
                disease_code = DISEASE_CLASSES[idx]
                disease_name = DISEASE_FULL_NAMES.get(disease_code, disease_code)
                
                predictions.append({
                    'label': disease_name,
                    'code': disease_code,
                    'confidence': confidence,
                    'raw_confidence': raw_confidence,  # Original uncalibrated score
                })
        
        # If no predictions above threshold, return top prediction anyway
        if not predictions and len(top_indices) > 0:
            idx = top_indices[0]
            disease_code = DISEASE_CLASSES[idx]
            disease_name = DISEASE_FULL_NAMES.get(disease_code, disease_code)
            predictions.append({
                'label': disease_name,
                'code': disease_code,
                'confidence': float(calibrated_probabilities[idx]),
                'raw_confidence': float(raw_probabilities[idx]),
            })
        
        # Adjust confidence based on reliability score
        # If reliability is low, reduce confidence further
        for pred in predictions:
            adjustment_factor = 0.7 + (0.3 * confidence_metrics['reliability_score'])
            pred['confidence'] = pred['confidence'] * adjustment_factor
            pred['confidence'] = max(0.0, min(1.0, pred['confidence']))  # Clip to [0, 1]
        
        # Get primary prediction
        primary = predictions[0] if predictions else None
        alternatives = predictions[1:] if len(predictions) > 1 else []
        
        # Generate recommendations based on primary prediction
        recommendations = generate_recommendations(primary['code'] if primary else None)
        
        return {
            'success': True,
            'primary_prediction': primary,
            'alternative_predictions': alternatives,
            'confidence_metrics': confidence_metrics,
            'recommendations': recommendations,
            'calibration_applied': True,
            'temperature': temperature
        }
        
    except Exception as e:
        return {
            'success': False,
            'error': str(e)
        }

# Export main function
if __name__ == "__main__":
    import sys
    import json
    
    if len(sys.argv) < 2:
        print(json.dumps({
            'success': False,
            'error': 'No image path provided'
        }))
        sys.exit(1)
    
    image_path = sys.argv[1]
    result = predict_calibrated(image_path)
    
    # Output JSON for the server
    print(json.dumps(result))
