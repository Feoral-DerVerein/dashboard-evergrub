# Manual BigQuery Setup Guide

Since `gcloud` CLI is not installed, follow these steps in the Google Cloud Console:

## Step 1: Enable BigQuery API

1. Go to: https://console.cloud.google.com/apis/library/bigquery.googleapis.com?project=negentropyai
2. Click **"Enable"**
3. Wait for activation (~30 seconds)

## Step 2: Create Dataset

1. Go to: https://console.cloud.google.com/bigquery?project=negentropyai
2. Click on your project `negentropyai` in the left sidebar
3. Click the three dots (⋮) next to the project name
4. Select **"Create dataset"**
5. Configure:
   - **Dataset ID:** `negentropy_analytics`
   - **Location:** `US (multiple regions in United States)` or match your Firebase region
   - **Default table expiration:** Never
6. Click **"Create dataset"**

## Step 3: Verify Dataset

You should now see `negentropy_analytics` under your project in the BigQuery Explorer.

## Step 4: Install Firebase Extension

1. Go to: https://console.firebase.google.com/project/negentropyai/extensions
2. Click **"Install extension"**
3. Search for: **"Stream Collections to BigQuery"**
4. Click **"Install in console"**
5. Configure:
   - **Collection path:** `sales`
   - **Dataset ID:** `negentropy_analytics`
   - **Table ID:** `firestore_sales_raw`
6. Review permissions and click **"Install extension"**

## Step 5: Wait for Initial Sync

The extension will export existing data (~5-10 minutes for initial sync).
New writes to Firestore will sync automatically within seconds.

## Step 6: Create Views

Once data is synced:

1. Go to BigQuery Console
2. Click **"Compose new query"**
3. Copy and paste the contents of `scripts/sql/create_timeseries_view.sql`
4. Click **"Run"**
5. Verify view created successfully

## Step 7: Test TimesFM

1. Copy and paste contents of `scripts/sql/test_timesfm_forecast.sql`
2. Click **"Run"**
3. You should see forecast results ✅

## Next Steps

After completing these steps, you're ready to:
- Deploy the Cloud Function (`functions/src/sync-forecasts.ts`)
- Set up daily scheduled queries
- Update dashboard to read from new forecast structure

---

**Need help?** The scripts are ready at:
- `scripts/sql/create_timeseries_view.sql`
- `scripts/sql/test_timesfm_forecast.sql`
- `scripts/sql/create_forecast_table.sql`
