"""
Skin Disease Detection Model Inference
Uses the trained EfficientNet-B2 model for multi-label classification
"""

import torch
import torch.nn as nn
from torchvision import transforms, models
from PIL import Image
import numpy as np
import os
import sys

# Model class (same as training)
class SkinDiseaseModel(nn.Module):
    def __init__(self, num_classes):
        super(SkinDiseaseModel, self).__init__()
        # Load pretrained EfficientNet-B2
        self.efficientnet = models.efficientnet_b2(pretrained=False)
        
        # Replace classifier with custom head for multi-label classification
        num_features = self.efficientnet.classifier[1].in_features
        self.efficientnet.classifier = nn.Sequential(
            nn.Dropout(p=0.3, inplace=True),
            nn.Linear(num_features, 512),
            nn.ReLU(),
            nn.Dropout(0.5),
            nn.Linear(512, num_classes),
            nn.Sigmoid()
        )
    
    def forward(self, x):
        return self.efficientnet(x)

# Disease class names (from _classes.csv)
DISEASE_CLASSES = [
    'AIDS', 'Acne', 'Actinic', 'Alopecia', 'Annulare', 'Areata', 'Atopic', 'Bullous',
    'Candidiasis', 'Contact', 'Contagiosum', 'Dermatitis', 'Exanthem', 'Genital',
    'Granuloma', 'Herpes', 'Impetigo', 'Keratoacanthoma', 'Keratosis', 'Lichen',
    'Lupus', 'Melanoma', 'Molluscum', 'Morphea', 'Onychomycosis', 'Pemphigoid',
    'Phototoxic', 'Pityriasis', 'Planus', 'Psoriasis', 'Reaction', 'Rosacea',
    'Rosea', 'Scabies', 'Sclerosis', 'Sclerosus', 'Seborrheic', 'Stasis',
    'Tinea', 'Tuberous', 'Tumor', 'Urticaria', 'Vascular', 'Vasculitis',
    'Viral', 'Vitiligo', 'Warts'
]

# Full disease names for better display
DISEASE_FULL_NAMES = {
    'AIDS': 'AIDS-related skin conditions',
    'Acne': 'Acne vulgaris',
    'Actinic': 'Actinic keratosis',
    'Alopecia': 'Alopecia (hair loss)',
    'Annulare': 'Granuloma annulare',
    'Areata': 'Alopecia areata',
    'Atopic': 'Atopic dermatitis',
    'Bullous': 'Bullous pemphigoid',
    'Candidiasis': 'Candidiasis (yeast infection)',
    'Contact': 'Contact dermatitis',
    'Contagiosum': 'Molluscum contagiosum',
    'Dermatitis': 'Dermatitis',
    'Exanthem': 'Viral exanthem',
    'Genital': 'Genital warts',
    'Granuloma': 'Granuloma',
    'Herpes': 'Herpes simplex',
    'Impetigo': 'Impetigo',
    'Keratoacanthoma': 'Keratoacanthoma',
    'Keratosis': 'Seborrheic keratosis',
    'Lichen': 'Lichen planus',
    'Lupus': 'Lupus erythematosus',
    'Melanoma': 'Melanoma (skin cancer)',
    'Molluscum': 'Molluscum contagiosum',
    'Morphea': 'Morphea',
    'Onychomycosis': 'Onychomycosis (nail fungus)',
    'Pemphigoid': 'Bullous pemphigoid',
    'Phototoxic': 'Phototoxic reaction',
    'Pityriasis': 'Pityriasis rosea',
    'Planus': 'Lichen planus',
    'Psoriasis': 'Psoriasis',
    'Reaction': 'Drug reaction',
    'Rosacea': 'Rosacea',
    'Rosea': 'Pityriasis rosea',
    'Scabies': 'Scabies',
    'Sclerosis': 'Systemic sclerosis',
    'Sclerosus': 'Lichen sclerosus',
    'Seborrheic': 'Seborrheic dermatitis',
    'Stasis': 'Stasis dermatitis',
    'Tinea': 'Tinea (ringworm)',
    'Tuberous': 'Tuberous sclerosis',
    'Tumor': 'Skin tumor',
    'Urticaria': 'Urticaria (hives)',
    'Vascular': 'Vascular lesion',
    'Vasculitis': 'Vasculitis',
    'Viral': 'Viral infection',
    'Vitiligo': 'Vitiligo',
    'Warts': 'Warts'
}

# Model configuration
IMAGE_SIZE = 224
MODEL_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'skin-model', 'best_model.pth')
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# Initialize model (global variable for faster inference)
model = None

def load_model():
    """Load the trained model"""
    global model
    
    if model is not None:
        return model
    
    print(f"Loading model from {MODEL_PATH}...")
    print(f"Using device: {DEVICE}")
    
    # Initialize model
    num_classes = len(DISEASE_CLASSES)
    model = SkinDiseaseModel(num_classes)
    
    # Load weights
    try:
        state_dict = torch.load(MODEL_PATH, map_location=DEVICE)
        model.load_state_dict(state_dict)
        model = model.to(DEVICE)
        model.eval()
        print("Model loaded successfully!")
        return model
    except Exception as e:
        print(f"Error loading model: {str(e)}")
        raise

def preprocess_image(image_path):
    """Preprocess image for model input"""
    transform = transforms.Compose([
        transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
    ])
    
    # Load and preprocess image
    image = Image.open(image_path).convert('RGB')
    image_tensor = transform(image).unsqueeze(0)  # Add batch dimension
    
    return image_tensor.to(DEVICE)

def predict(image_path, top_k=3, threshold=0.3):
    """
    Predict skin diseases from an image
    
    Args:
        image_path: Path to the image file
        top_k: Number of top predictions to return
        threshold: Minimum confidence threshold for predictions
    
    Returns:
        dict: Prediction results with label, confidence, and recommendations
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
            probabilities = outputs.cpu().numpy()[0]
        
        # Get top predictions
        top_indices = np.argsort(probabilities)[::-1][:top_k]
        
        # Filter by threshold and format results
        predictions = []
        for idx in top_indices:
            confidence = float(probabilities[idx])
            if confidence >= threshold:
                disease_code = DISEASE_CLASSES[idx]
                disease_name = DISEASE_FULL_NAMES.get(disease_code, disease_code)
                
                predictions.append({
                    'label': disease_name,
                    'code': disease_code,
                    'confidence': confidence
                })
        
        # If no predictions above threshold, return top prediction anyway
        if not predictions and len(top_indices) > 0:
            idx = top_indices[0]
            disease_code = DISEASE_CLASSES[idx]
            disease_name = DISEASE_FULL_NAMES.get(disease_code, disease_code)
            predictions.append({
                'label': disease_name,
                'code': disease_code,
                'confidence': float(probabilities[idx])
            })
        
        # Get primary prediction
        primary = predictions[0] if predictions else None
        alternatives = predictions[1:] if len(predictions) > 1 else []
        
        # Generate recommendations based on primary prediction
        recommendations = generate_recommendations(primary['code'] if primary else None)
        
        return {
            'success': True,
            'primary_prediction': primary,
            'alternative_predictions': alternatives,
            'all_probabilities': {
                DISEASE_CLASSES[i]: float(probabilities[i]) 
                for i in range(len(DISEASE_CLASSES))
            },
            'recommendations': recommendations
        }
        
    except Exception as e:
        return {
            'success': False,
            'error': str(e)
        }

def generate_recommendations(disease_code):
    """Generate recommendations based on the predicted disease"""
    
    recommendations_db = {
        'Acne': [
            'Cleanse face twice daily with gentle cleanser',
            'Avoid touching or picking at affected areas',
            'Use non-comedogenic skincare products',
            'Consider topical treatments with benzoyl peroxide or salicylic acid',
            'Consult dermatologist for persistent cases'
        ],
        'Psoriasis': [
            'Keep skin moisturized with thick creams or ointments',
            'Avoid triggers like stress, infections, and skin injuries',
            'Use prescribed topical treatments regularly',
            'Consider phototherapy if recommended by doctor',
            'Maintain a healthy lifestyle and manage stress'
        ],
        'Eczema': [
            'Apply moisturizer immediately after bathing',
            'Avoid harsh soaps and hot water',
            'Identify and avoid triggers',
            'Use prescribed corticosteroid creams as directed',
            'Wear soft, breathable fabrics'
        ],
        'Melanoma': [
            '⚠️ URGENT: Consult a dermatologist immediately',
            'Do not attempt self-treatment',
            'Avoid sun exposure and use SPF 50+ sunscreen',
            'Monitor for any changes in size, shape, or color',
            'Early detection is crucial for treatment success'
        ],
        'Herpes': [
            'Keep affected area clean and dry',
            'Avoid touching or scratching lesions',
            'Use prescribed antiviral medications',
            'Avoid intimate contact during outbreaks',
            'Consult doctor for antiviral treatment options'
        ],
        'Fungal': [
            'Keep affected area clean and dry',
            'Use antifungal creams as prescribed',
            'Avoid sharing personal items',
            'Wear breathable fabrics',
            'Complete full treatment course even if symptoms improve'
        ]
    }
    
    # Map disease codes to recommendation categories
    disease_mapping = {
        'Acne': 'Acne',
        'Psoriasis': 'Psoriasis',
        'Atopic': 'Eczema',
        'Dermatitis': 'Eczema',
        'Seborrheic': 'Eczema',
        'Contact': 'Eczema',
        'Melanoma': 'Melanoma',
        'Herpes': 'Herpes',
        'Tinea': 'Fungal',
        'Candidiasis': 'Fungal',
        'Onychomycosis': 'Fungal'
    }
    
    category = disease_mapping.get(disease_code, 'General')
    
    if category in recommendations_db:
        return recommendations_db[category]
    else:
        return [
            'Avoid scratching or irritating the affected area',
            'Keep the area clean and dry',
            'Consult a healthcare professional for proper diagnosis',
            'Follow prescribed treatment plan',
            'Monitor for any changes or worsening symptoms'
        ]

# CLI interface for testing
if __name__ == '__main__':
    import json
    
    if len(sys.argv) < 2:
        print(json.dumps({'success': False, 'error': 'No image path provided'}))
        sys.exit(1)
    
    image_path = sys.argv[1]
    
    if not os.path.exists(image_path):
        print(json.dumps({'success': False, 'error': f'Image file not found: {image_path}'}))
        sys.exit(1)
    
    # Make prediction
    result = predict(image_path)
    
    # Output JSON for Node.js to parse
    print(json.dumps(result))
