-- TimesFM Test Query
-- This query tests if TimesFM is working correctly in BigQuery ML
-- Run this AFTER creating the timeseries_sales view

-- Test TimesFM forecasting with a small sample
SELECT
  tenant_id,
  product_name,
  forecast_timestamp,
  forecast_value,
  standard_error,
  confidence_level,
  prediction_interval_lower_bound,
  prediction_interval_upper_bound
FROM ML.FORECAST(
  MODEL `negentropyai.negentropy_analytics.timeseries_sales`,
  STRUCT(
    7 AS horizon,  -- 7 days forecast
    0.95 AS confidence_level  -- 95% confidence interval
  )
)
WHERE tenant_id IS NOT NULL
LIMIT 20;

-- If this returns results without errors, TimesFM is working! ✅
