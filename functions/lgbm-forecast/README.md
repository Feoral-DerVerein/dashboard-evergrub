# LightGBM Forecasting - Cloud Function

## 🎯 Qué hace esta función

Entrena modelos LightGBM automáticamente usando datos de ventas de BigQuery y genera forecasts de 7 días.

### Características

- ✅ **Cold start safe**: Funciona con 0 datos (skip productos sin historial)
- ✅ **Mínimo 14 días**: Solo entrena si hay suficiente historial
- ✅ **Automático**: Guarda forecasts en Firestore
- ✅ **Feature engineering**: Lags, rolling stats, features temporales
- ✅ **CORS enabled**: Llamadas desde frontend

---

## 📦 Estructura

```
functions/lgbm-forecast/
├── main.py              # Cloud Function code
├── requirements.txt     # Python dependencies
├── deploy.sh            # Deployment script
└── README.md           # This file
```

---

## 🚀 Desplegar

### Prerequisitos

1. **gcloud CLI instalado**
   ```bash
   brew install --cask google-cloud-sdk
   ```

2. **Autenticación**
   ```bash
   gcloud auth login
   gcloud config set project negentropyai
   ```

3. **Billing activado** en GCP (gratis hasta cierto punto)

### Deployment

```bash
cd /Users/felipeortegaalcantar/.gemini/antigravity/scratch

# Dar permisos al script
chmod +x functions/lgbm-forecast/deploy.sh

# Deploy
./functions/lgbm-forecast/deploy.sh
```

⏱️ **Tiempo**: ~5-7 minutos primera vez

---

## 🧪 Probar

### Desde cURL

```bash
curl -X POST https://europe-west3-negentropyai.cloudfunctions.net/lgbm-forecast \
  -H "Content-Type: application/json" \
  -d '{
    "tenant_id": "TU_USER_UID",
    "product_ids": ["producto1", "producto2"],
    "horizon": 7
  }'
```

### Desde tu App

Ya configurado en `timesFmService.ts` - solo lee de Firestore.

---

## 📊 Cómo funciona

### 1. Consulta BigQuery
```sql
SELECT DATE(timestamp), SUM(quantity) as sales
FROM sales_raw_changelog
WHERE product_id = 'X' AND tenant_id = 'Y'
GROUP BY date
```

### 2. Feature Engineering
- Lag features (1, 7, 14 días)
- Rolling mean/std (7, 14 días)
- Temporal: day of week, month, weekend
- Trend: day index

### 3. Entrena LightGBM
- Train/val split 85/15
- Early stopping (10 rounds)
- RMSE metric

### 4. Forecast 7 días
- Usa últimas features conocidas
- Actualiza features temporales
- Confidence intervals ±30%

### 5. Guarda en Firestore
```
forecasts/{tenant_id}_{product_id}
```

---

## ⚙️ Lógica de Cold Start

```python
if len(historical_data) < 14:
    return {
        'status': 'skipped',
        'reason': 'insufficient_data'
    }
```

**Resultado**: Productos sin historial no causan errores, solo se saltan.

---

## 💰 Costos

### Cloud Functions (Gen 2)
- **Invocaciones**: 2M gratis/mes
- **Compute time**: 400K GB-segundos gratis/mes
- **Estimado**: < $5/mes para tiendas pequeñas

### BigQuery
- **Queries**: 1TB gratis/mes
- **Forecast query**: ~10MB por producto
- **Estimado**: Gratis para < 100 productos

**Total**: **< $5/mes** o GRATIS si estás bajo los límites.

---

## 🔧 Troubleshooting

### "Permission denied"
```bash
# Asegurar permisos BigQuery
gcloud projects add-iam-policy-binding negentropyai \
  --member="serviceAccount:negentropyai@appspot.gserviceaccount.com" \
  --role="roles/bigquery.dataViewer"
```

### "Deployment failed"
- Verifica que billing esté activado
- Asegúrate de que APIs estén enabled:
  ```bash
  gcloud services enable cloudfunctions.googleapis.com
  gcloud services enable cloudbuild.googleapis.com
  ```

### "No forecasts generated"
- Normal si no hay 14+ días de datos
- Espera a acumular historial
- Verifica BigQuery tiene ventas

---

## 📅 Automatización (Opcional)

### Cloud Scheduler (ejecución nocturna)

```bash
gcloud scheduler jobs create http nightly-lgbm-forecast \
  --schedule="0 2 * * *" \
  --uri="https://europe-west3-negentropyai.cloudfunctions.net/lgbm-forecast" \
  --http-method=POST \
  --message-body='{"tenant_id":"TU_TENANT_ID","horizon":7}' \
  --time-zone="Europe/Madrid"
```

**Resultado**: Forecasts se regeneran automáticamente cada noche a las 2am.

---

## 📞 Soporte

Ver logs en tiempo real:
```bash
gcloud functions logs read lgbm-forecast --region=europe-west3
```

---

**Status**: ✅ Listo para deploy  
**Última actualización**: 2026-02-09
