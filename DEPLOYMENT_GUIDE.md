# TimesFM Integration - Deployment Guide

## 🎯 Quick Start

You have completed all code changes! Now follow these steps to deploy:

---

## Step 1: Manual BigQuery Setup (15 minutes)

Follow the guide in [`BIGQUERY_MANUAL_SETUP.md`](file:///Users/felipeortegaalcantar/.gemini/antigravity/scratch/BIGQUERY_MANUAL_SETUP.md)

**Summary:**
1. Enable BigQuery API in GCP Console
2. Create `negentropy_analytics` dataset
3. Install Firebase Extension: "Stream Collections to BigQuery"
   - Collection: `sales`
   - Dataset: `negentropy_analytics`
   - Table: `firestore_sales_raw`

---

## Step 2: Create BigQuery Views (5 minutes)

After Firebase extension syncs data (~10 minutes wait):

### 2.1 Create Timeseries View

```bash
# In BigQuery Console, run:
cat scripts/sql/create_timeseries_view.sql
```

Or manually:
1. Go to https://console.cloud.google.com/bigquery?project=negentropyai
2. Click "Compose new query"
3. Paste contents of `scripts/sql/create_timeseries_view.sql`
4. Click "Run"

### 2.2 Test TimesFM

```bash
cat scripts/sql/test_timesfm_forecast.sql
```

Expected result: 10-20 rows of forecast data ✅

---

## Step 3: Deploy Cloud Function (10 minutes)

### 3.1 Install Dependencies

```bash
cd functions
npm install
```

### 3.2 Build and Deploy

```bash
npm run build
firebase deploy --only functions:syncForecastsToFirebase
```

### 3.3 Test Cloud Function

```bash
# Manual trigger
curl -X POST https://us-central1-negentropyai.cloudfunctions.net/syncForecastsToFirebase

# Check Firestore for data
# Navigate to: Firebase Console → Firestore → forecasts collection
```

---

## Step 4: Set Up Daily Automation (10 minutes)

### 4.1 BigQuery Scheduled Query

1. Go to: https://console.cloud.google.com/bigquery/scheduled-queries?project=negentropyai
2. Click **"Create scheduled query"**
3. Configure:
   - **Query name:** `negentropy-daily-forecast`
   - **Schedule:** `Every day at 02:00 AM`
   - **Query:** Paste contents of `scripts/sql/create_forecast_table.sql`
4. Click **"Save"**

### 4.2 Cloud Scheduler (Triggers Cloud Function)

```bash
gcloud scheduler jobs create http sync-forecasts \
  --location=us-central1 \
  --schedule="0 3 * * *" \
  --uri="https://us-central1-negentropyai.cloudfunctions.net/syncForecastsToFirebase" \
  --http-method=POST \
  --description="Sync BigQuery forecasts to Firebase daily"
```

Or manually in Console:
1. Go to: https://console.cloud.google.com/cloudscheduler?project=negentropyai
2. Click **"Create job"**
3. Configure:
   - Name: `sync-forecasts`
   - Frequency: `0 3 * * *` (3 AM daily)
   - Target: HTTP
   - URL: `https://us-central1-negentropyai.cloudfunctions.net/syncForecastsToFirebase`
   - HTTP Method: POST

---

## Step 5: Test Dashboard (5 minutes)

```bash
# Start local dev server
npm run dev
```

Open: http://localhost:8082/dashboard

**What to verify:**
- ✅ All 3 forecast charts load
- ✅ No console errors
- ✅ Forecast data appears on charts
- ✅ Tooltips show predicted values

---

## Step 6: Verify End-to-End Pipeline (24 hours)

After first night (next day):

1. Check BigQuery table has new data:
   ```sql
   SELECT COUNT(*) FROM `negentropyai.negentropy_analytics.forecast_daily`
   WHERE DATE(generated_at) = CURRENT_DATE()
   ```

2. Check Firestore has updated forecasts:
   - Firebase Console → Firestore → `forecasts/{your_uid}/sales/forecast_7d`
   - `generated_at` should be recent

3. Refresh dashboard - forecasts should update automatically

---

## 🧪 Troubleshooting

### No forecasts in BigQuery

**Issue:** `test_timesfm_forecast.sql` returns empty

**Fix:**
1. Check Firebase extension is running: Firebase Console → Extensions
2. Verify sales data exists: `SELECT COUNT(*) FROM negentropy_analytics.firestore_sales_raw`
3. Wait 10-15 minutes for initial sync

### Cloud Function fails

**Issue:** 500 error when calling function

**Fix:**
1. Check logs: `firebase functions:log`
2. Verify BigQuery table exists and has data
3. Check IAM permissions: Cloud Function service account needs BigQuery Data Viewer role

### Dashboard shows no forecasts

**Issue:** Charts empty or loading forever

**Fix:**
1. Open browser console (F12)
2. Look for Firebase errors
3. Verify forecast document exists in Firestore
4. Run `timesFmService.testConnection()` in console

---

## 📊 Architecture Summary

```
Daily at 2 AM:
  BigQuery Scheduled Query → Creates forecast_daily table

Daily at 3 AM:
  Cloud Function → Reads BigQuery → Writes to Firebase

On Dashboard Load:
  Frontend → Reads Firebase → Renders Charts
```

**No more Nixtla API calls!** All forecasting is done in BigQuery.

---

## 🗑️ Cleanup (Optional)

After verifying everything works:

1. Remove Nixtla API key from `.env.local`:
   ```bash
   # Comment out or delete:
   # VITE_NIXTLA_API_KEY=...
   ```

2. Archive old forecasting setup:
   ```bash
   mv TIMESFM_SETUP.md TIMESFM_SETUP_OLD.md
   ```

---

## ✅ Success Checklist

- [ ] BigQuery dataset created
- [ ] Firebase extension installed and syncing
- [ ] Timeseries view created
- [ ] TimesFM test query returns forecasts
- [ ] Cloud Function deployed successfully
- [ ] Cloud Function manual test writes to Firestore
- [ ] BigQuery Scheduled Query configured
- [ ] Cloud Scheduler job configured
- [ ] Dashboard charts show forecasts
- [ ] End-to-end pipeline verified after 24h

---

**Need help?** All scripts are in:
- `scripts/sql/` - All BigQuery SQL files
- `functions/src/sync-forecasts.ts` - Cloud Function
- `src/services/timesFmService.ts` - Updated service

🚀 **You're ready to deploy!**
