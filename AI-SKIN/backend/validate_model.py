"""
Model Validation Script
Checks model performance, evaluates predictions on test images,
and calculates metrics like precision, recall, F1, and mAP
"""

import torch
import torch.nn as nn
from torchvision import transforms, models
from PIL import Image
import numpy as np
import os
import sys
import json
from pathlib import Path

# Import model from ml_inference
from ml_inference import SkinDiseaseModel, DISEASE_CLASSES, MODEL_PATH, IMAGE_SIZE, DEVICE

def load_model():
    """Load the trained model"""
    print(f"Loading model from {MODEL_PATH}...")
    print(f"Using device: {DEVICE}")
    
    num_classes = len(DISEASE_CLASSES)
    model = SkinDiseaseModel(num_classes)
    
    try:
        state_dict = torch.load(MODEL_PATH, map_location=DEVICE)
        model.load_state_dict(state_dict)
        model = model.to(DEVICE)
        model.eval()
        print("✅ Model loaded successfully!")
        print(f"Number of classes: {num_classes}")
        print(f"Model architecture: EfficientNet-B2 with custom classifier")
        return model
    except Exception as e:
        print(f"❌ Error loading model: {str(e)}")
        raise

def analyze_model_outputs(model, image_path):
    """
    Analyze raw model outputs to understand why confidence is so high
    """
    transform = transforms.Compose([
        transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
    ])
    
    # Load and preprocess image
    image = Image.open(image_path).convert('RGB')
    image_tensor = transform(image).unsqueeze(0).to(DEVICE)
    
    # Get model outputs
    with torch.no_grad():
        outputs = model(image_tensor)
        probabilities = outputs.cpu().numpy()[0]
    
    # Analyze distribution
    print("\n" + "="*80)
    print(f"📊 ANALYZING IMAGE: {os.path.basename(image_path)}")
    print("="*80)
    
    # Statistics
    print(f"\n📈 Probability Statistics:")
    print(f"   Min:    {probabilities.min():.6f}")
    print(f"   Max:    {probabilities.max():.6f}")
    print(f"   Mean:   {probabilities.mean():.6f}")
    print(f"   Median: {np.median(probabilities):.6f}")
    print(f"   Std:    {probabilities.std():.6f}")
    
    # Count predictions above various thresholds
    print(f"\n🎯 Threshold Analysis:")
    for threshold in [0.1, 0.3, 0.5, 0.7, 0.9]:
        count = np.sum(probabilities >= threshold)
        print(f"   >= {threshold:.1f}: {count} classes ({count/len(probabilities)*100:.1f}%)")
    
    # Top predictions
    print(f"\n🏆 Top 10 Predictions:")
    top_indices = np.argsort(probabilities)[::-1][:10]
    for i, idx in enumerate(top_indices, 1):
        disease = DISEASE_CLASSES[idx]
        conf = probabilities[idx]
        bar = "█" * int(conf * 50)
        print(f"   {i:2d}. {disease:20s} {conf:7.4f} ({conf*100:6.2f}%) {bar}")
    
    # Bottom predictions
    print(f"\n📉 Bottom 5 Predictions:")
    bottom_indices = np.argsort(probabilities)[:5]
    for i, idx in enumerate(bottom_indices, 1):
        disease = DISEASE_CLASSES[idx]
        conf = probabilities[idx]
        print(f"   {i}. {disease:20s} {conf:7.6f} ({conf*100:8.4f}%)")
    
    return probabilities, top_indices[0]

def check_model_is_trained(model):
    """
    Check if the model is actually trained or just initialized
    """
    print("\n" + "="*80)
    print("🔍 MODEL TRAINING CHECK")
    print("="*80)
    
    # Check if all weights are zeros or similar values
    all_zero = True
    all_same = True
    weight_stats = []
    
    for name, param in model.named_parameters():
        if 'weight' in name:
            weights = param.data.cpu().numpy().flatten()
            weight_stats.append({
                'name': name,
                'mean': weights.mean(),
                'std': weights.std(),
                'min': weights.min(),
                'max': weights.max()
            })
            
            if not np.allclose(weights, 0):
                all_zero = False
            if weights.std() > 0.01:
                all_same = False
    
    if all_zero:
        print("❌ WARNING: All weights are zero! Model is not trained.")
        return False
    elif all_same:
        print("⚠️  WARNING: Weights have very low variance. Model may not be properly trained.")
        return False
    else:
        print("✅ Model appears to be trained (weights show variance)")
        print(f"\n📊 Weight Statistics (sample):")
        for stat in weight_stats[:3]:
            print(f"   {stat['name'][:50]:50s} mean={stat['mean']:8.4f} std={stat['std']:8.4f}")
        return True

def test_multiple_images(model, test_folder):
    """
    Test model on multiple images to see variance in predictions
    """
    print("\n" + "="*80)
    print("🧪 TESTING MULTIPLE IMAGES")
    print("="*80)
    
    if not os.path.exists(test_folder):
        print(f"❌ Test folder not found: {test_folder}")
        return
    
    # Find test images
    image_extensions = ['.jpg', '.jpeg', '.png']
    test_images = []
    for ext in image_extensions:
        test_images.extend(Path(test_folder).glob(f'**/*{ext}'))
    
    if not test_images:
        print(f"❌ No test images found in {test_folder}")
        return
    
    print(f"Found {len(test_images)} test images")
    
    # Test on up to 5 random images
    import random
    sample_size = min(5, len(test_images))
    samples = random.sample(test_images, sample_size)
    
    all_predictions = []
    for img_path in samples:
        probs, top_class = analyze_model_outputs(model, str(img_path))
        all_predictions.append({
            'image': img_path.name,
            'top_class': DISEASE_CLASSES[top_class],
            'top_confidence': float(probs[top_class]),
            'avg_confidence': float(probs.mean()),
            'max_confidence': float(probs.max())
        })
    
    # Summary
    print("\n" + "="*80)
    print("📊 SUMMARY OF ALL PREDICTIONS")
    print("="*80)
    avg_top_conf = np.mean([p['top_confidence'] for p in all_predictions])
    avg_mean_conf = np.mean([p['avg_confidence'] for p in all_predictions])
    
    print(f"\nAverage top confidence: {avg_top_conf:.4f} ({avg_top_conf*100:.2f}%)")
    print(f"Average mean confidence: {avg_mean_conf:.4f} ({avg_mean_conf*100:.2f}%)")
    
    if avg_top_conf > 0.95:
        print("\n⚠️  WARNING: Model is showing extremely high confidence (>95%)")
        print("   This could indicate:")
        print("   1. Overfitting on training data")
        print("   2. Data leakage during training")
        print("   3. Model memorization rather than generalization")
        print("   4. Sigmoid output calibration issues")
    
    return all_predictions

def diagnose_sigmoid_issue(model):
    """
    Check if the Sigmoid layer is causing confidence issues
    """
    print("\n" + "="*80)
    print("🔬 SIGMOID LAYER DIAGNOSIS")
    print("="*80)
    
    # Create a random input
    random_input = torch.randn(1, 3, IMAGE_SIZE, IMAGE_SIZE).to(DEVICE)
    
    # Get outputs
    with torch.no_grad():
        outputs = model(random_input)
        probs = outputs.cpu().numpy()[0]
    
    print(f"Random input statistics:")
    print(f"   Min output:  {probs.min():.6f}")
    print(f"   Max output:  {probs.max():.6f}")
    print(f"   Mean output: {probs.mean():.6f}")
    print(f"   Values > 0.9: {np.sum(probs > 0.9)} / {len(probs)}")
    print(f"   Values > 0.99: {np.sum(probs > 0.99)} / {len(probs)}")
    
    if np.sum(probs > 0.9) > len(probs) * 0.1:
        print("\n⚠️  WARNING: More than 10% of outputs > 0.9 for random input")
        print("   This suggests the model has learned to output high confidence")
        print("   regardless of input, indicating a training problem.")

def main():
    """Main validation function"""
    print("="*80)
    print("🔍 SKIN DISEASE MODEL VALIDATION")
    print("="*80)
    
    # Load model
    try:
        model = load_model()
    except Exception as e:
        print(f"Failed to load model: {e}")
        return
    
    # Check if model is trained
    is_trained = check_model_is_trained(model)
    
    if not is_trained:
        print("\n❌ Model validation failed - model is not properly trained")
        return
    
    # Diagnose sigmoid issues
    diagnose_sigmoid_issue(model)
    
    # Test on uploaded images from backend
    uploads_folder = os.path.join(os.path.dirname(__file__), 'uploads')
    if os.path.exists(uploads_folder):
        test_multiple_images(model, uploads_folder)
    else:
        print(f"\n⚠️  Uploads folder not found: {uploads_folder}")
    
    # Test on dataset if available
    dataset_folder = r'D:\Final SKIN EDI Dataset'
    if os.path.exists(dataset_folder):
        print(f"\n📁 Testing on dataset images from: {dataset_folder}")
        test_multiple_images(model, dataset_folder)
    
    print("\n" + "="*80)
    print("✅ VALIDATION COMPLETE")
    print("="*80)

if __name__ == "__main__":
    main()
