#!/usr/bin/env bash

# ==============================================================================
# Mohamed Rashad Educational Platform - Quick VPS Deployment Script
# ==============================================================================

set -e

echo "🚀 Starting Deployment Process..."

# 1. Backend Build
echo "📦 Building Backend..."
cd backend
npm install --legacy-peer-deps
npm run build
cd ..

# 2. Frontend Build
echo "🎨 Building Frontend..."
cd frontend
npm install --legacy-peer-deps
npm run build
cd ..

# 3. Restart PM2 Process
echo "🔄 Reloading PM2 Processes..."
if command -v pm2 &> /dev/null; then
    pm2 restart ecosystem.config.js || pm2 start ecosystem.config.js
    pm2 save
    echo "✅ PM2 process restarted successfully!"
else
    echo "⚠️ PM2 is not installed globally. Install it with: npm install -g pm2"
fi

echo "🎉 Deployment Completed Successfully!"
