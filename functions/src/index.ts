import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import express, { Request, Response } from "express";
import cors from "cors";
import { authenticateApiKey } from "./middleware/auth";
import { ingestSales, ingestInventory, ingestProducts, ingestRaw } from "./api/ingest";

admin.initializeApp();

// Create Express app for API routes
const app = express();

// Middleware
app.use(cors({ origin: true })); // Enable CORS for all origins
app.use(express.json()); // Parse JSON bodies

// API Routes (with authentication)
app.post('/api/v1/ingest/sales', authenticateApiKey, ingestSales);
app.post('/api/v1/ingest/inventory', authenticateApiKey, ingestInventory);
app.post('/api/v1/ingest/products', authenticateApiKey, ingestProducts);
app.post('/api/v1/ingest/raw', authenticateApiKey, ingestRaw);

// Health check endpoint (no auth required)
app.get('/api/v1/health', (req: Request, res: Response) => {
    res.status(200).json({
        status: 'ok',
        message: 'Negentropy API is running',
        timestamp: new Date().toISOString()
    });
});

// Export as Cloud Function (publicly accessible)
export const api = functions.runWith({
    invoker: 'public'
}).https.onRequest(app);

// Legacy function (keep for backward compatibility)
export const chatWithGemini = functions.https.onCall(async (data, context) => {
    return { text: "✅ REBUILD SUCCESS: Backend is responding from the fresh environment." };
});

// export * from './api/forecast';
// export * from './sync-forecasts';
export { mcp } from './mcp';
