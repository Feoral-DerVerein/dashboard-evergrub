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
exports.getTimeFMForecast = void 0;
const functions = __importStar(require("firebase-functions"));
// @ts-nocheck
const aiplatform_1 = require("@google-cloud/aiplatform");
// Initialize Vertex AI Client
// Note: We create the client inside the function or globally. 
// Global is better for cold starts, but need to handle auth.
// ADC (Application Default Credentials) work automatically in Cloud Functions.
const clientOptions = {
    apiEndpoint: 'us-central1-aiplatform.googleapis.com', // Default to us-central1, configurable
};
// We will instantiate client lazily or based on region if needed
// For now, assume us-central1 for the endpoint
const predictionServiceClient = new aiplatform_1.PredictionServiceClient(clientOptions);
exports.getTimeFMForecast = functions.runWith({
    secrets: ["TIMESFM_ENDPOINT_ID"], // Optional: if using Secret Manager
    timeoutSeconds: 300,
    memory: "1GB" // Giving it some breathing room
}).https.onCall(async (data, context) => {
    // 1. Authentication Check
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'The function must be called while authenticated.');
    }
    const { history, horizon = 7, frequency = 'D' } = data;
    if (!history || history.length === 0) {
        throw new functions.https.HttpsError('invalid-argument', 'Historical data is required.');
    }
    try {
        // 2. Configuration
        const projectId = process.env.GCP_PROJECT || process.env.GCLOUD_PROJECT;
        const location = process.env.GCP_LOCATION || 'us-central1';
        // Endpoint ID should be provided via environment variable
        const endpointId = process.env.TIMESFM_ENDPOINT_ID;
        if (!projectId || !endpointId) {
            console.error("Missing configuration: GCP_PROJECT or TIMESFM_ENDPOINT_ID");
            throw new functions.https.HttpsError('failed-precondition', 'TimesFM backend configuration missing (Project/Endpoint ID).');
        }
        const endpoint = `projects/${projectId}/locations/${location}/endpoints/${endpointId}`;
        console.log(`🚀 Sending prediction request to Vertex AI: ${endpoint}`);
        console.log(`   History points: ${history.length}, Horizon: ${horizon}`);
        // 3. Format Payload for TimesFM
        // TimesFM typically expects: { "instances": [...], "parameters": {...} }
        // Instance structure: { "input": [values], "forecast_horizon": horizon }
        // Note: Check specific TimesFM signature in Model Garden. 
        // Assuming standard univariate signature:
        const values = history.map(h => h.value);
        const instance = {
            input: values,
            forecast_horizon: horizon
        };
        const instanceValue = aiplatform_1.helpers.toValue(instance);
        const instances = [instanceValue];
        const request = {
            endpoint,
            instances,
            // parameters: helpers.toValue({}) // Add parameters if needed
        };
        // 4. Call Vertex AI
        const [response] = await predictionServiceClient.predict(request);
        console.log("✅ Vertex AI Prediction received");
        // 5. Parse Response
        const predictions = response.predictions;
        if (!predictions || predictions.length === 0) {
            return { success: false, forecasts: [] };
        }
        // TimesFM output is usually just the array of forecasted values
        const forecastValues = aiplatform_1.helpers.fromValue(predictions[0]);
        // Depending on model, it might be nested. 
        // e.g. { output: [...] } or just [...]
        // Let's assume it returns { output: [v1, v2, ...] } or [v1, v2, ...]
        let rawValues = [];
        if (Array.isArray(forecastValues)) {
            rawValues = forecastValues;
        }
        else if (forecastValues && Array.isArray(forecastValues.output)) {
            rawValues = forecastValues.output;
        }
        else {
            console.warn("Unexpected prediction format:", forecastValues);
            // Verify if it is just a plain number (unlikely for horizon > 1)
            // fallback logic could go here
        }
        // 6. Map to Response Format
        // We need to generate timestamps for the forecast
        const lastDate = new Date(history[history.length - 1].date);
        const forecasts = rawValues.map((val, idx) => {
            const d = new Date(lastDate);
            d.setDate(d.getDate() + (idx + 1));
            return {
                timestamp: d.toISOString(),
                value: val
            };
        });
        return {
            success: true,
            forecasts
        };
    }
    catch (error) {
        console.error("❌ Vertex AI Error:", error);
        throw new functions.https.HttpsError('internal', `Vertex AI prediction failed: ${error.message}`, { details: error });
    }
});
//# sourceMappingURL=forecast.js.map