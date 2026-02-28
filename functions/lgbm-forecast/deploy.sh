#!/bin/bash

# Deploy LightGBM Forecast Cloud Function
# Run from project root: ./functions/lgbm-forecast/deploy.sh

echo "🚀 Deploying LightGBM Forecast Cloud Function..."

gcloud functions deploy lgbm-forecast \
  --gen2 \
  --runtime python311 \
  --trigger-http \
  --allow-unauthenticated \
  --entry-point generate_forecasts \
  --region europe-west3 \
  --timeout 540s \
  --memory 2GB \
  --max-instances 10 \
  --source ./functions/lgbm-forecast \
  --project negentropyai

echo "✅ Deployment complete!"
echo "📍 Function URL: https://europe-west3-negentropyai.cloudfunctions.net/lgbm-forecast"
