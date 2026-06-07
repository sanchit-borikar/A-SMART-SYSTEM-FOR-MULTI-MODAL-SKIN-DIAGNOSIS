#!/usr/bin/env python3
"""
Simple test script to verify Python and dependencies are working
Run this to check if ML inference will work

Usage: python test_inference.py
"""

import sys
import os

print("🧪 Testing Python ML Environment...\n")

# Test Python version
print(f"✅ Python Version: {sys.version}")
print(f"   Executable: {sys.executable}\n")

# Test NumPy
try:
    import numpy as np
    print(f"✅ NumPy installed: {np.__version__}")
    test_array = np.array([1, 2, 3])
    print(f"   Test array: {test_array}\n")
except ImportError:
    print("❌ NumPy not installed")
    print("   Install: pip install numpy\n")

# Test Pillow
try:
    from PIL import Image
    print(f"✅ Pillow installed")
    print("   Image library ready\n")
except ImportError:
    print("❌ Pillow not installed")
    print("   Install: pip install pillow\n")

# Test TensorFlow
try:
    import tensorflow as tf
    print(f"✅ TensorFlow installed: {tf.__version__}")
    print("   Ready for ML inference\n")
except ImportError:
    print("⚠️  TensorFlow not installed (optional)")
    print("   Install: pip install tensorflow\n")

# Test PyTorch
try:
    import torch
    print(f"✅ PyTorch installed: {torch.__version__}")
    print("   Ready for ML inference\n")
except ImportError:
    print("⚠️  PyTorch not installed (optional)")
    print("   Install: pip install torch torchvision\n")

print("=" * 50)
if 'numpy' in sys.modules and 'PIL' in sys.modules:
    print("✅ Minimum requirements met!")
    print("   App will work with dummy predictions")
else:
    print("❌ Missing required packages")
    print("   Install: pip install numpy pillow")

if 'tensorflow' in sys.modules or 'torch' in sys.modules:
    print("✅ ML framework available!")
    print("   Ready for real model inference")
else:
    print("⚠️  No ML framework found")
    print("   App will use dummy predictions (OK for testing)")

print("=" * 50)
print("\n✨ Test complete!")
