-- View to expand sales with their nested items
-- Makes it easy to query individual line items from each sale
-- 
-- Execute in BigQuery Console:
-- https://console.cloud.google.com/bigquery?project=negentropyai

CREATE OR REPLACE VIEW `negentropyai.firestore_export.sales_with_items` AS
SELECT
  -- Sale-level fields
  document_name,
  JSON_EXTRACT_SCALAR(data, '$.sale_id') AS sale_id,
  JSON_EXTRACT_SCALAR(data, '$.tenant_id') AS tenant_id,
  PARSE_TIMESTAMP('%Y-%m-%dT%H:%M:%E*SZ', JSON_EXTRACT_SCALAR(data, '$.sale_date')) AS sale_date,
  PARSE_TIMESTAMP('%Y-%m-%dT%H:%M:%E*SZ', JSON_EXTRACT_SCALAR(data, '$.created_at')) AS created_at,
  
  -- Total sale amounts
  CAST(JSON_EXTRACT_SCALAR(data, '$.total_price') AS FLOAT64) AS total_price,
  CAST(JSON_EXTRACT_SCALAR(data, '$.total_tax') AS FLOAT64) AS total_tax,
  
  -- Payment info
  JSON_EXTRACT_SCALAR(data, '$.payment_method') AS payment_method,
  JSON_EXTRACT_SCALAR(data, '$.payment_status') AS payment_status,
  
  -- Item details (from nested array)
  JSON_EXTRACT_SCALAR(item, '$.product_id') AS product_id,
  JSON_EXTRACT_SCALAR(item, '$.product_name') AS product_name,
  JSON_EXTRACT_SCALAR(item, '$.category') AS category,
  CAST(JSON_EXTRACT_SCALAR(item, '$.quantity') AS INT64) AS quantity,
  CAST(JSON_EXTRACT_SCALAR(item, '$.unit_price') AS FLOAT64) AS unit_price,
  CAST(JSON_EXTRACT_SCALAR(item, '$.subtotal') AS FLOAT64) AS subtotal,
  CAST(JSON_EXTRACT_SCALAR(item, '$.discount') AS FLOAT64) AS discount,
  JSON_EXTRACT_SCALAR(item, '$.sku') AS sku,
  JSON_EXTRACT_SCALAR(item, '$.barcode') AS barcode

FROM 
  `negentropyai.firestore_export.sales_raw_changelog`,
  -- UNNEST expands the array of items into separate rows
  UNNEST(JSON_EXTRACT_ARRAY(data, '$.items')) AS item

WHERE 
  -- Only process valid sales
  JSON_EXTRACT_SCALAR(data, '$.sale_date') IS NOT NULL
  AND JSON_EXTRACT_SCALAR(data, '$.tenant_id') IS NOT NULL
  -- Ensure items have required fields
  AND JSON_EXTRACT_SCALAR(item, '$.product_name') IS NOT NULL
  AND JSON_EXTRACT_SCALAR(item, '$.quantity') IS NOT NULL;
