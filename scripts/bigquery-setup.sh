#!/bin/bash
# BigQuery Setup Script for Negentropy AI
# This script sets up the BigQuery infrastructure for TimesFM forecasting

set -e  # Exit on error

PROJECT_ID="negentropyai"
DATASET_ID="negentropy_analytics"
REGION="us-central1"  # Default, will try to auto-detect from Firebase

echo "🚀 Starting BigQuery Setup for Negentropy AI"
echo "================================================"

# Step 1: Set the active project
echo ""
echo "📋 Step 1/5: Setting active GCP project..."
gcloud config set project $PROJECT_ID
echo "✅ Project set to: $PROJECT_ID"

# Step 2: Enable BigQuery API
echo ""
echo "📋 Step 2/5: Enabling BigQuery API..."
gcloud services enable bigquery.googleapis.com
echo "✅ BigQuery API enabled"

# Step 3: Check if dataset already exists
echo ""
echo "📋 Step 3/5: Checking for existing dataset..."
if bq ls --project_id=$PROJECT_ID | grep -q $DATASET_ID; then
    echo "⚠️  Dataset '$DATASET_ID' already exists. Skipping creation."
else
    echo "📋 Creating dataset '$DATASET_ID' in region '$REGION'..."
    bq mk --dataset --location=$REGION $PROJECT_ID:$DATASET_ID
    echo "✅ Dataset created successfully"
fi

# Step 4: Verify dataset
echo ""
echo "📋 Step 4/5: Verifying dataset..."
bq show $PROJECT_ID:$DATASET_ID
echo "✅ Dataset verified"

# Step 5: Create initial tables and views (placeholders)
echo ""
echo "📋 Step 5/5: Setting up initial schema..."
echo "⏭️  SQL views will be created after Firebase export is configured"

echo ""
echo "================================================"
echo "✅ BigQuery setup complete!"
echo ""
echo "📝 Next steps:"
echo "   1. Configure Firebase Extension: Export Collections to BigQuery"
echo "   2. Export the 'sales' collection to this dataset"
echo "   3. Run the SQL scripts to create views and forecasts"
echo ""
echo "🔗 BigQuery Console:"
echo "   https://console.cloud.google.com/bigquery?project=$PROJECT_ID"
