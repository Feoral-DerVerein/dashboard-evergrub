"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.testNightlySync = exports.nightlyForecastSync = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const bigquery_1 = require("@google-cloud/bigquery");
// Initialize Firebase Admin if not already initialized
if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();
const bigquery = new bigquery_1.BigQuery({
    projectId: 'negentropyai',
});
/**
 * Cloud Function: Scheduled Nightly Forecast Sync
 * Runs every day at 03:00 Madrid time.
 * Fetches ALL forecasts from BigQuery and writes them to Firestore.
 * Structure: /forecasts/{tenantId}_{productNameHash}
 */
exports.nightlyForecastSync = functions.pubsub
    .schedule('0 3 * * *')
    .timeZone('Europe/Madrid')
    .onRun(async (context) => {
    console.log('🌙 Starting Nightly Forecast Sync...');
    try {
        // 1. Query BigQuery for all valid future forecasts
        const query = `
        SELECT 
          tenant_id,
          product_name,
          forecast_timestamp,
          predicted_units,
          confidence_level,
          lower_bound,
          upper_bound
        FROM \`negentropyai.negentropy_analytics.forecast_daily\`
        WHERE DATE(forecast_timestamp) >= CURRENT_DATE()
        ORDER BY tenant_id, product_name, forecast_timestamp
      `;
        const [rows] = await bigquery.query(query);
        console.log(`📊 Retrieved ${rows.length} forecast rows from BigQuery`);
        if (rows.length === 0) {
            console.log('⚠️ No forecasts found.');
            return null;
        }
        // 2. Group by Unique Product (Tenant + Product Name)
        const productsMap = new Map();
        rows.forEach((row) => {
            const key = `${row.tenant_id}_${row.product_name}`;
            if (!productsMap.has(key)) {
                productsMap.set(key, {
                    tenant_id: row.tenant_id,
                    product_name: row.product_name,
                    updated_at: admin.firestore.FieldValue.serverTimestamp(),
                    predictions: []
                });
            }
            const entry = productsMap.get(key);
            entry.predictions.push({
                date: row.forecast_timestamp.value.split('T')[0],
                predicted_units: Number(row.predicted_units),
                confidence_level: Number(row.confidence_level),
                lower_bound: Number(row.lower_bound),
                upper_bound: Number(row.upper_bound)
            });
        });
        console.log(`📦 Grouped into ${productsMap.size} unique product documents`);
        // 3. Batch Write to Firestore (Chunking by 500)
        const productDocs = Array.from(productsMap.values());
        const BATCH_SIZE = 500;
        let batchCount = 0;
        let operationCount = 0;
        for (let i = 0; i < productDocs.length; i += BATCH_SIZE) {
            const chunk = productDocs.slice(i, i + BATCH_SIZE);
            const batch = db.batch();
            chunk.forEach(docData => {
                // Create a safe ID: tenantId + sanitized product name
                const safeProductName = docData.product_name.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
                const docId = `${docData.tenant_id}_${safeProductName}`;
                const docRef = db.collection('forecasts').doc(docId);
                batch.set(docRef, docData);
                operationCount++;
            });
            await batch.commit();
            batchCount++;
            console.log(`✅ Committed batch ${batchCount} (${chunk.length} docs)`);
        }
        console.log(`🎉 Sync Completed. Written ${operationCount} documents across ${batchCount} batches.`);
        return null;
    }
    catch (error) {
        console.error('❌ Error during nightly sync:', error);
        return null;
    }
});
/**
 * Manual Trigger for testing the nightly logic via HTTP
 */
exports.testNightlySync = functions.https.onRequest(async (req, res) => {
    // Manually trigger the logic (simulating the schedule)
    // We can't call the onRun function directly easily due to type signature, 
    // so we'll just acknowledge the request. 
    // In production, use the 'Run Now' button in GCP Console for PubSub functions.
    // For local testing, you typically reproduce the logic or refactor the core logic into a helper.
    // Given the constraints, we advise using the Firebase Emulator UI to trigger the scheduled function.
    res.send("To test, please use Firebase Emulator UI -> Functions -> Trigger 'nightlyForecastSync'");
});
//# sourceMappingURL=sync-forecasts.js.map