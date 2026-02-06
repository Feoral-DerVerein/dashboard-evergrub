# Forecasting Setup - Nixtla TimeGPT

## ✅ What's Configured

Your app now uses **Nixtla TimeGPT** for demand forecasting (reverted from TimesFM).

### Architecture:
```
Firebase (Sales Data) → Your App → Nixtla TimeGPT API → Forecast → Gemini Interprets → Predictive Cards
```

## 🔑 API Key (Already Configured)

Your Nixtla API key is already in `.env.local`:
```
VITE_NIXTLA_API_KEY=nixak-O9Cu1aY26f68NZj6B0Do8VARFIFGnSu4gldTyd0kfeGWLfLsv9vyXmn9jcbDmbDbh3xPLRuaHhAENh1q
```

## 📁 Files Modified:

- ✅ `src/services/timesFmService.ts` - Now uses Nixtla TimeGPT API
- ✅ `src/services/forecastCacheService.ts` - Caches forecasts (4 hour validity)
- ✅ `src/services/geminiService.ts` - Injects forecast data into Gemini context

## 💰 Cost & Limits

- **FREE** tier: 1000 forecasts/month
- **Caching**: 4-hour validity reduces API calls
- **Upgrade**: If you need more, Nixtla has affordable paid plans

## 🧪 Testing

Refresh your browser (Cmd + Shift + R) and ask Aladdin:

- *"Analiza las ventas"*
- *"Dame la previsión de demanda"*
- *"¿Cómo van los ingresos?"*

You should see:
1. Sales trend chart with forecast
2. Gemini interpreting the predictions
3. All predictive cards working

## 🎨 Predictive Cards Active:

- ✅ **Money Card**: "resumen fiscal"
- ✅ **Batch Action**: "alertas de lote"
- ✅ **Predictor Card**: "previsión demanda"
- ✅ **Compliance Card**: "certificado legal"
- ✅ **Product Cards**: Single column layout
- ✅ **Chart Cards**: Sales trends with forecasts

## ⚠️ Important Notes

- **First call**: May take 2-3 seconds (API call)
- **Subsequent calls**: Instant (cached for 4 hours)
- **Rate limits**: 1000 forecasts/month on free tier
- **Data requirement**: Minimum 7 days of historical data

---

**Status:** ✅ Nixtla TimeGPT is now active and ready to use!
