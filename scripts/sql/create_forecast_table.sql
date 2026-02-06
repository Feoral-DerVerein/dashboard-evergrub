-- Production Forecast Table
-- This query generates the daily forecast table for all tenants and products
-- Will be run daily via BigQuery Scheduled Query

CREATE OR REPLACE TABLE `negentropyai.negentropy_analytics.forecast_daily` AS
SELECT
  tenant_id,
  product_name,
  forecast_timestamp,
  forecast_value AS predicted_units,
  standard_error,
  confidence_level,
  prediction_interval_lower_bound AS lower_bound,
  prediction_interval_upper_bound AS upper_bound,
  CURRENT_TIMESTAMP() AS generated_at
FROM ML.FORECAST(
  MODEL `negentropyai.negentropy_analytics.timeseries_sales`,
  STRUCT(
    7 AS horizon,
    0.90 AS confidence_level
  )
)
WHERE 
  tenant_id IS NOT NULL
  AND forecast_value IS NOT NULL
ORDER BY 
  tenant_id, 
  product_name, 
  forecast_timestamp;

-- Verification: Count forecasts generated
SELECT 
  COUNT(DISTINCT tenant_id) as tenants,
  COUNT(DISTINCT product_name) as products,
  COUNT(*) as total_forecasts,
  MIN(forecast_timestamp) as forecast_start,
  MAX(forecast_timestamp) as forecast_end
FROM `negentropyai.negentropy_analytics.forecast_daily`;
