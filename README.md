# Multi-Modal Skin Assessment — Research Prototype

**A mobile assessment flow that combines a skin-image upload with symptom inputs.**

[![CI](https://github.com/sanchit-borikar/A-SMART-SYSTEM-FOR-MULTI-MODAL-SKIN-DIAGNOSIS/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/sanchit-borikar/A-SMART-SYSTEM-FOR-MULTI-MODAL-SKIN-DIAGNOSIS/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/sanchit-borikar/A-SMART-SYSTEM-FOR-MULTI-MODAL-SKIN-DIAGNOSIS)](LICENSE)
[![Top language](https://img.shields.io/github/languages/top/sanchit-borikar/A-SMART-SYSTEM-FOR-MULTI-MODAL-SKIN-DIAGNOSIS)](https://github.com/sanchit-borikar/A-SMART-SYSTEM-FOR-MULTI-MODAL-SKIN-DIAGNOSIS)
[![Last commit](https://img.shields.io/github/last-commit/sanchit-borikar/A-SMART-SYSTEM-FOR-MULTI-MODAL-SKIN-DIAGNOSIS)](https://github.com/sanchit-borikar/A-SMART-SYSTEM-FOR-MULTI-MODAL-SKIN-DIAGNOSIS/commits/master)

This repository contains an Expo / React Native app, an Express API, and a Python inference script. It is an educational and research prototype.

> **Medical disclaimer:** This project is not a medical tool, medical device, or substitute for a qualified clinician. It has not been clinically validated and must not be used to diagnose, treat, or make care decisions. The repository does not include trained model weights. When no model is available, the inference script returns a randomized development placeholder; those results are not predictions.

## What is in the repository

- Mobile screens for sign-in, a symptom-and-image assessment, results, history, and a disclaimer.
- An Express API with image upload, health, chat, and health-tip routes.
- A Python inference entry point that looks for a model under `AI-SKIN/backend/models/my_model`.
- A Supabase upload path and optional email configuration. Those features require valid private server configuration.

The `my_model` directory contains only a placeholder file in this repository. The README therefore does not claim a working 47-class classifier or validated recommendations.

## Architecture

```mermaid
flowchart LR
  User[User] --> Mobile[Expo / React Native app]
  Mobile --> API[Express API]
  API --> Python[Python inference script]
  Python --> Model[Optional local model files]
  Python -. no model installed .-> Demo[Random development placeholder]
  API --> Supabase[Supabase upload/storage integration]
  API --> Email[Optional SMTP email]
```

## Run locally

Requirements: Node.js, Python, and npm.

### 1. Start the API

```sh
cd AI-SKIN/backend
npm install
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
npm start
```

The API listens on port `4000` by default. Add Supabase and email values only if you are exercising those server features. Keep service-role keys and SMTP passwords in this backend `.env`; never put them in the Expo app.

### 2. Start the mobile app

In another terminal:

```sh
cd AI-SKIN/SkinDiseaseDetector
npm install
cp .env.example .env
npx expo start
```

Set `EXPO_PUBLIC_API_BASE_URL` in the mobile `.env`. Use `http://10.0.2.2:4000/api` for the Android emulator, `http://localhost:4000/api` for an iOS simulator or local web, or your computer's LAN address for a physical device. This URL is public app configuration, not a secret.

### 3. Run the development checks

```sh
cd AI-SKIN/backend
python -m unittest test_inference_fallback.py
node --check server.js
python -m py_compile inference.py
```

The inference test checks only the shape and range of the **dummy fallback**. It does not test diagnostic quality. The mobile project has a lint command but no UI test suite yet.

## Screenshots

<!-- Replace these paths with real captures before publishing. -->

![Assessment flow](docs/screenshots/skin-assessment.png)
<!-- Capture: use a synthetic test image or a non-identifiable sample image; show the symptom form and image-preview step. Do not include a real person's face or health information. -->

![Prototype result state](docs/screenshots/skin-placeholder-result.png)
<!-- Capture: show the development placeholder state and label it visibly as a placeholder; never present it as a real diagnosis. -->

## Engineering notes

The app separates mobile input, API handling, and Python inference. A model path can be configured, but model files are intentionally not included in this repository.

**Personalize before publishing:** add one challenge you personally faced and what you learned from it. Do not describe the placeholder fallback as ML accuracy or clinical validation.

## Roadmap

- Replace the random fallback with an explicit unavailable-model response.
- Add a model card, dataset provenance, evaluation protocol, and class-level metrics before presenting any trained model.
- Add API and mobile integration tests.
- Make network, upload, and retention behavior clear to users.
- Keep the medical disclaimer visible in the app and documentation.

## License

MIT. See [LICENSE](LICENSE).

## Links

- [Source code](https://github.com/sanchit-borikar/A-SMART-SYSTEM-FOR-MULTI-MODAL-SKIN-DIAGNOSIS)
- [Issues](https://github.com/sanchit-borikar/A-SMART-SYSTEM-FOR-MULTI-MODAL-SKIN-DIAGNOSIS/issues)
