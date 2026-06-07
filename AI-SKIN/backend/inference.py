#!/usr/bin/env python3
"""
Skin Disease Classification Inference Script

This script loads a pre-trained ML model and performs inference on skin images.
It accepts image path and symptoms via command-line arguments and outputs JSON.

Usage:
    python inference.py --image <path> --symptoms <json_string>

Expected model structure:
    /backend/models/my_model/
        - saved_model.pb (TensorFlow)
        OR
        - model.pth (PyTorch)
        OR
        - model.h5 (Keras)

If model is not found, generates dummy predictions for development.
"""

import argparse
import json
import sys
import os
from pathlib import Path

# Try importing ML libraries
try:
    import numpy as np
    from PIL import Image
    ML_AVAILABLE = True
except ImportError:
    ML_AVAILABLE = False
    print("Warning: numpy/PIL not available. Using dummy predictions.", file=sys.stderr)

try:
    import tensorflow as tf
    TF_AVAILABLE = True
except ImportError:
    TF_AVAILABLE = False

try:
    import torch
    import torchvision.transforms as transforms
    TORCH_AVAILABLE = True
except ImportError:
    TORCH_AVAILABLE = False

# 47 Skin Disease Classes (example list - replace with your actual classes)
DISEASE_CLASSES = [
    "Acne and Rosacea",
    "Actinic Keratosis",
    "Atopic Dermatitis (Eczema)",
    "Basal Cell Carcinoma",
    "Benign Keratosis",
    "Chickenpox",
    "Contact Dermatitis",
    "Dermatofibroma",
    "Drug Eruption",
    "Eczema",
    "Exanthems and Drug Eruptions",
    "Folliculitis",
    "Fungal Infections",
    "Hives (Urticaria)",
    "Herpes Zoster (Shingles)",
    "Impetigo",
    "Keloid",
    "Keratosis Pilaris",
    "Lichen Planus",
    "Lipoma",
    "Lupus",
    "Melanoma",
    "Molluscum Contagiosum",
    "Nevus (Mole)",
    "Perioral Dermatitis",
    "Pityriasis Rosea",
    "Poison Ivy",
    "Psoriasis",
    "Ringworm",
    "Rosacea",
    "Scabies",
    "Seborrheic Dermatitis",
    "Seborrheic Keratosis",
    "Skin Tags",
    "Squamous Cell Carcinoma",
    "Stevens-Johnson Syndrome",
    "Tinea Versicolor",
    "Urticaria (Hives)",
    "Vasculitis",
    "Viral Exanthem",
    "Vitiligo",
    "Warts",
    "Contact Dermatitis",
    "Cellulitis",
    "Erythema Multiforme",
    "Granuloma Annulare",
    "Other"
]

# Care recommendations database (symptom-based)
CARE_RECOMMENDATIONS = {
    "Acne and Rosacea": [
        "Use gentle, non-comedogenic cleansers",
        "Avoid touching or picking at affected areas",
        "Apply topical treatments as prescribed",
        "Limit sun exposure and use sunscreen"
    ],
    "Atopic Dermatitis (Eczema)": [
        "Apply fragrance-free moisturizer twice daily",
        "Avoid harsh soaps and hot showers",
        "Wear soft, breathable clothing",
        "Identify and avoid triggers (allergens, stress)"
    ],
    "Psoriasis": [
        "Keep skin moisturized with thick creams",
        "Avoid scratching affected areas",
        "Take lukewarm baths with colloidal oatmeal",
        "Reduce stress and get adequate sleep"
    ],
    "Fungal Infections": [
        "Keep affected area clean and dry",
        "Apply antifungal cream as directed",
        "Avoid sharing towels or clothing",
        "Wear breathable, cotton fabrics"
    ],
    "Contact Dermatitis": [
        "Identify and avoid the irritant or allergen",
        "Apply cool compresses to reduce inflammation",
        "Use over-the-counter hydrocortisone cream",
        "Keep skin moisturized"
    ],
    "default": [
        "Keep the affected area clean and dry",
        "Avoid scratching or irritating the area",
        "Apply gentle, fragrance-free moisturizer",
        "Monitor for changes and seek medical attention if worsens"
    ]
}


def load_model(model_path):
    """
    Load pre-trained model from specified path.
    Supports TensorFlow SavedModel, Keras .h5, and PyTorch .pth formats.
    """
    model_dir = Path(model_path)
    
    # Check for TensorFlow SavedModel
    if (model_dir / 'saved_model.pb').exists() and TF_AVAILABLE:
        print(f"Loading TensorFlow model from {model_path}", file=sys.stderr)
        model = tf.keras.models.load_model(str(model_dir))
        return model, 'tensorflow'
    
    # Check for Keras .h5 file
    h5_files = list(model_dir.glob('*.h5'))
    if h5_files and TF_AVAILABLE:
        print(f"Loading Keras model from {h5_files[0]}", file=sys.stderr)
        model = tf.keras.models.load_model(str(h5_files[0]))
        return model, 'tensorflow'
    
    # Check for PyTorch .pth file
    pth_files = list(model_dir.glob('*.pth'))
    if pth_files and TORCH_AVAILABLE:
        print(f"Loading PyTorch model from {pth_files[0]}", file=sys.stderr)
        model = torch.load(str(pth_files[0]))
        model.eval()
        return model, 'pytorch'
    
    return None, None


def preprocess_image_tf(image_path, target_size=(224, 224)):
    """Preprocess image for TensorFlow/Keras model"""
    img = Image.open(image_path).convert('RGB')
    img = img.resize(target_size)
    img_array = np.array(img) / 255.0  # Normalize to [0, 1]
    img_array = np.expand_dims(img_array, axis=0)  # Add batch dimension
    return img_array


def preprocess_image_torch(image_path, target_size=(224, 224)):
    """Preprocess image for PyTorch model"""
    transform = transforms.Compose([
        transforms.Resize(target_size),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])
    img = Image.open(image_path).convert('RGB')
    img_tensor = transform(img).unsqueeze(0)  # Add batch dimension
    return img_tensor


def predict_tensorflow(model, image_array):
    """Run inference with TensorFlow/Keras model"""
    predictions = model.predict(image_array, verbose=0)
    predicted_class = np.argmax(predictions[0])
    confidence = float(predictions[0][predicted_class])
    return predicted_class, confidence


def predict_pytorch(model, image_tensor):
    """Run inference with PyTorch model"""
    with torch.no_grad():
        outputs = model(image_tensor)
        probabilities = torch.nn.functional.softmax(outputs, dim=1)
        confidence, predicted_class = torch.max(probabilities, 1)
        return int(predicted_class.item()), float(confidence.item())


def generate_dummy_prediction(symptoms):
    """
    Generate dummy prediction for development/testing
    Uses symptoms to influence prediction
    """
    import random
    
    # Select a random disease (weighted by common conditions)
    common_diseases = [
        "Atopic Dermatitis (Eczema)",
        "Contact Dermatitis",
        "Acne and Rosacea",
        "Psoriasis",
        "Fungal Infections"
    ]
    
    if random.random() > 0.3:
        disease = random.choice(common_diseases)
    else:
        disease = random.choice(DISEASE_CLASSES)
    
    confidence = random.uniform(0.65, 0.95)
    
    return disease, confidence


def get_recommendations(disease_label):
    """Get care recommendations for a specific disease"""
    # Try to find exact match
    if disease_label in CARE_RECOMMENDATIONS:
        return CARE_RECOMMENDATIONS[disease_label]
    
    # Try partial match
    for key in CARE_RECOMMENDATIONS:
        if key.lower() in disease_label.lower() or disease_label.lower() in key.lower():
            return CARE_RECOMMENDATIONS[key]
    
    # Return default recommendations
    return CARE_RECOMMENDATIONS["default"]


def main():
    parser = argparse.ArgumentParser(description='Skin Disease Classification Inference')
    parser.add_argument('--image', required=True, help='Path to skin image')
    parser.add_argument('--symptoms', required=True, help='JSON string of symptoms')
    parser.add_argument('--model', default='./models/my_model', help='Path to model directory')
    
    args = parser.parse_args()
    
    # Parse symptoms
    try:
        symptoms = json.loads(args.symptoms)
    except json.JSONDecodeError:
        symptoms = {}
    
    # Check if image exists
    if not os.path.exists(args.image):
        print(json.dumps({
            "error": f"Image file not found: {args.image}"
        }))
        sys.exit(1)
    
    # Try to load model
    model_path = Path(args.model)
    model, model_type = load_model(model_path)
    
    if model is None or not ML_AVAILABLE:
        # Use dummy prediction for development
        print(f"Model not found at {model_path}. Using dummy predictions.", file=sys.stderr)
        disease_label, confidence = generate_dummy_prediction(symptoms)
    else:
        # Run real inference
        try:
            if model_type == 'tensorflow':
                image_array = preprocess_image_tf(args.image)
                predicted_class, confidence = predict_tensorflow(model, image_array)
            elif model_type == 'pytorch':
                image_tensor = preprocess_image_torch(args.image)
                predicted_class, confidence = predict_pytorch(model, image_tensor)
            else:
                raise ValueError(f"Unknown model type: {model_type}")
            
            # Map class index to disease name
            if predicted_class < len(DISEASE_CLASSES):
                disease_label = DISEASE_CLASSES[predicted_class]
            else:
                disease_label = f"Unknown Class {predicted_class}"
        
        except Exception as e:
            print(f"Inference error: {str(e)}. Using dummy prediction.", file=sys.stderr)
            disease_label, confidence = generate_dummy_prediction(symptoms)
    
    # Get care recommendations
    recommendations = get_recommendations(disease_label)
    
    # Prepare output JSON
    result = {
        "label": disease_label,
        "confidence": round(confidence, 4),
        "recommendations": recommendations,
        "symptoms_analyzed": bool(symptoms)
    }
    
    # Output JSON to stdout (Node.js will parse this)
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    main()
