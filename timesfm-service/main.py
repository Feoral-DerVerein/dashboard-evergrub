from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import timesfm
import numpy as np
from google.cloud import bigquery
import os

app = FastAPI(title="TimesFM Forecasting Service")

# Initialize TimesFM model (loaded once at startup)
tfm = None

@app.on_event("startup")
async def startup_event():
    """Load TimesFM model on startup"""
    global tfm
    try:
        print("🚀 Loading TimesFM model...")
        tfm = timesfm.TimesFm(
            context_len=512,
            horizon_len=128,
            input_patch_len=32,
            output_patch_len=128,
            num_layers=20,
            model_dims=1280,
        )
        tfm.load_from_checkpoint(repo_id="google/timesfm-1.0-200m")
        print("✅ TimesFM model loaded successfully")
    except Exception as e:
        print(f"❌ Error loading TimesFM: {e}")
        raise

class ForecastRequest(BaseModel):
    """Request body for forecast endpoint"""
    product_id: str
    history: List[float]  # Historical sales data
    forecast_days: Optional[int] = 7  # Number of days to forecast

class ForecastResponse(BaseModel):
    """Response body for forecast endpoint"""
    product_id: str
    forecast: List[float]
    confidence_intervals: Optional[dict] = None

@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "TimesFM Forecasting API",
        "version": "1.0.0"
    }

@app.get("/health")
async def health():
    """Detailed health check"""
    return {
        "status": "healthy",
        "model_loaded": tfm is not None,
        "endpoints": ["/", "/health", "/forecast", "/forecast-from-bigquery"]
    }

@app.post("/forecast", response_model=ForecastResponse)
async def forecast(request: ForecastRequest):
    """
    Generate sales forecast using TimesFM
    
    Args:
        request: ForecastRequest with product_id, historical data, and forecast horizon
    
    Returns:
        ForecastResponse with forecasted values
    """
    if tfm is None:
        raise HTTPException(status_code=503, detail="TimesFM model not loaded")
    
    if len(request.history) < 7:
        raise HTTPException(
            status_code=400, 
            detail="Need at least 7 days of historical data for forecasting"
        )
    
    try:
        # Convert to numpy array
        history = np.array([request.history])
        
        # Generate forecast
        forecast_result = tfm.forecast(
            history,
            freq=[0],  # Daily frequency
            horizon_len=request.forecast_days
        )
        
        # Extract forecast values
        forecast_values = forecast_result[0].tolist()
        
        return ForecastResponse(
            product_id=request.product_id,
            forecast=forecast_values
        )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Forecast error: {str(e)}")

@app.post("/forecast-from-bigquery")
async def forecast_from_bigquery(
    product_id: str,
    tenant_id: str,
    forecast_days: int = 7
):
    """
    Fetch historical sales from BigQuery and generate forecast
    
    Args:
        product_id: Product identifier
        tenant_id: User/tenant identifier
        forecast_days: Number of days to forecast
    
    Returns:
        Forecast response with predicted values
    """
    if tfm is None:
        raise HTTPException(status_code=503, detail="TimesFM model not loaded")
    
    try:
        # Initialize BigQuery client
        client = bigquery.Client()
        
        # Query to get last 60 days of sales for this product
        query = f"""
        SELECT 
            DATE(timestamp) as sale_date,
            SUM(CAST(JSON_VALUE(data, '$.quantity') AS INT64)) as total_quantity
        FROM `negentropyai.firestore_export.sales_raw_changelog_raw_changelog`
        WHERE 
            JSON_VALUE(data, '$.product_name') = @product_id
            AND JSON_VALUE(data, '$.tenant_id') = @tenant_id
            AND timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 60 DAY)
            AND operation IN ('CREATE', 'UPDATE')
        GROUP BY sale_date
        ORDER BY sale_date ASC
        """
        
        job_config = bigquery.QueryJobConfig(
            query_parameters=[
                bigquery.ScalarQueryParameter("product_id", "STRING", product_id),
                bigquery.ScalarQueryParameter("tenant_id", "STRING", tenant_id),
            ]
        )
        
        # Execute query
        query_job = client.query(query, job_config=job_config)
        results = query_job.result()
        
        # Extract sales history
        history = [row.total_quantity for row in results]
        
        if len(history) < 7:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient data: only {len(history)} days of sales found. Need at least 7 days."
            )
        
        # Generate forecast
        history_array = np.array([history])
        forecast_result = tfm.forecast(
            history_array,
            freq=[0],
            horizon_len=forecast_days
        )
        
        forecast_values = forecast_result[0].tolist()
        
        return {
            "product_id": product_id,
            "historical_days": len(history),
            "forecast_days": forecast_days,
            "forecast": forecast_values,
            "historical_data": history
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"BigQuery forecast error: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8080)
