# TimesFM Forecasting Service for Negentropy AI

This service provides sales forecasting using Google's TimesFM model, deployed on Cloud Run.

## Endpoints

### `GET /`
Health check endpoint

### `GET /health`
Detailed health status

### `POST /forecast`
Generate forecast from provided historical data

**Request:**
```json
{
  "product_id": "manzanas_golden",
  "history": [10, 12, 15, 13, 14, 16, 15, 17, 18, 16],
  "forecast_days": 7
}
```

**Response:**
```json
{
  "product_id": "manzanas_golden",
  "forecast": [17.2, 18.1, 17.8, 18.5, 19.0, 18.3, 17.9]
}
```

### `POST /forecast-from-bigquery`
Fetch data from BigQuery and generate forecast

**Request:**
```json
{
  "product_id": "manzanas_golden",
  "tenant_id": "your-firebase-uid",
  "forecast_days": 7
}
```

## Deployment to Cloud Run

```bash
# Build and deploy
gcloud run deploy timesfm-service \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --memory 2Gi \
  --cpu 1 \
  --timeout 300
```

## Environment Variables

None required - uses Application Default Credentials for BigQuery access.

## Cost Estimate

- **Memory:** 2GB
- **CPU:** 1 vCPU
- **Estimated cost:** $2-5 USD/month with moderate usage
- **Free tier:** 2 million requests/month
