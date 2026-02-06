-- Vista de series temporales para ventas con nested items
-- Usa UNNEST para expandir el array de items en cada venta
-- 
-- Ejecutar en BigQuery Console:
-- https://console.cloud.google.com/bigquery?project=negentropyai

CREATE OR REPLACE VIEW `negentropyai.firestore_export.timeseries_sales` AS
SELECT
  -- Parsear la fecha de venta como TIMESTAMP
  PARSE_TIMESTAMP('%Y-%m-%dT%H:%M:%E*SZ', JSON_EXTRACT_SCALAR(data, '$.sale_date')) AS date,
  
  -- Extraer nombre del producto del item
  JSON_EXTRACT_SCALAR(item, '$.product_name') AS product_name,
  
  -- Cantidad vendida (convertir a INT64)
  CAST(JSON_EXTRACT_SCALAR(item, '$.quantity') AS INT64) AS quantity,
  
  -- Revenue del item (subtotal)
  CAST(JSON_EXTRACT_SCALAR(item, '$.subtotal') AS FLOAT64) AS revenue

FROM 
  `negentropyai.firestore_export.sales_raw_changelog_raw_changelog`,
  -- UNNEST expande el array de items en filas separadas
  UNNEST(JSON_EXTRACT_ARRAY(data, '$.items')) AS item

WHERE 
  -- Filtrar por tenant_id
  JSON_EXTRACT_SCALAR(data, '$.tenant_id') = '0HiiAijldlcDbpOSwLLiYXhgs4j1'
  -- Solo ventas con fecha válida
  AND JSON_EXTRACT_SCALAR(data, '$.sale_date') IS NOT NULL
  -- Solo items con datos completos
  AND JSON_EXTRACT_SCALAR(item, '$.product_name') IS NOT NULL
  AND JSON_EXTRACT_SCALAR(item, '$.quantity') IS NOT NULL
  AND JSON_EXTRACT_SCALAR(item, '$.subtotal') IS NOT NULL;
