# Quick Start Script for Skin Disease Detector App
# Run this to start both backend and check mobile app

Write-Host "🩺 Starting Skin Disease Detector App..." -ForegroundColor Cyan
Write-Host ""

# Check if Node.js is installed
Write-Host "Checking prerequisites..." -ForegroundColor Yellow
$nodeVersion = node --version 2>$null
if ($nodeVersion) {
    Write-Host "✅ Node.js installed: $nodeVersion" -ForegroundColor Green
} else {
    Write-Host "❌ Node.js not found! Please install from https://nodejs.org/" -ForegroundColor Red
    exit 1
}

# Check if Python is installed
$pythonVersion = python --version 2>$null
if ($pythonVersion) {
    Write-Host "✅ Python installed: $pythonVersion" -ForegroundColor Green
} else {
    Write-Host "⚠️  Python not found. Inference will use dummy predictions." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "📡 Starting Backend Server..." -ForegroundColor Cyan
Write-Host "   Backend will run on http://0.0.0.0:4000" -ForegroundColor Gray
Write-Host ""

# Start backend in a new window
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'd:\Skin disease detector app\backend'; Write-Host '🚀 Backend Server Starting...' -ForegroundColor Green; node server.js"

# Wait a moment for backend to start
Start-Sleep -Seconds 3

# Test backend health
Write-Host "Testing backend connection..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "http://localhost:4000/api/health" -Method Get -TimeoutSec 5
    if ($response.status -eq "ok") {
        Write-Host "✅ Backend is running successfully!" -ForegroundColor Green
    }
} catch {
    Write-Host "⚠️  Backend may still be starting... Check the backend window." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "📱 Mobile App Commands:" -ForegroundColor Cyan
Write-Host "   To start the mobile app, open a new terminal and run:" -ForegroundColor Gray
Write-Host "   cd 'd:\Skin disease detector app\SkinDiseaseDetector'" -ForegroundColor White
Write-Host "   npx expo start" -ForegroundColor White
Write-Host ""
Write-Host "⚠️  IMPORTANT: Update your IP address in SkinDiseaseDetector/utils/api.ts" -ForegroundColor Yellow
Write-Host "   Your current IP addresses:" -ForegroundColor Gray
Get-NetIPAddress -AddressFamily IPv4 | Where-Object {$_.IPAddress -notlike "127.*"} | Select-Object -First 3 | ForEach-Object {
    Write-Host "   - $($_.IPAddress)" -ForegroundColor White
}

Write-Host ""
Write-Host "📧 Don't forget to configure email in backend/.env file!" -ForegroundColor Yellow
Write-Host ""
Write-Host "✨ Setup complete! Check the README.md for detailed instructions." -ForegroundColor Green
