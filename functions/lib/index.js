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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.mcp = exports.chatWithGemini = exports.api = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const auth_1 = require("./middleware/auth");
const ingest_1 = require("./api/ingest");
admin.initializeApp();
// Create Express app for API routes
const app = (0, express_1.default)();
// Middleware
app.use((0, cors_1.default)({ origin: true })); // Enable CORS for all origins
app.use(express_1.default.json()); // Parse JSON bodies
// API Routes (with authentication)
app.post('/api/v1/ingest/sales', auth_1.authenticateApiKey, ingest_1.ingestSales);
app.post('/api/v1/ingest/inventory', auth_1.authenticateApiKey, ingest_1.ingestInventory);
app.post('/api/v1/ingest/products', auth_1.authenticateApiKey, ingest_1.ingestProducts);
app.post('/api/v1/ingest/raw', auth_1.authenticateApiKey, ingest_1.ingestRaw);
// Health check endpoint (no auth required)
app.get('/api/v1/health', (req, res) => {
    res.status(200).json({
        status: 'ok',
        message: 'Negentropy API is running',
        timestamp: new Date().toISOString()
    });
});
// Export as Cloud Function (publicly accessible)
exports.api = functions.runWith({
    invoker: 'public'
}).https.onRequest(app);
// Legacy function (keep for backward compatibility)
exports.chatWithGemini = functions.https.onCall(async (data, context) => {
    return { text: "✅ REBUILD SUCCESS: Backend is responding from the fresh environment." };
});
// export * from './api/forecast';
// export * from './sync-forecasts';
var mcp_1 = require("./mcp");
Object.defineProperty(exports, "mcp", { enumerable: true, get: function () { return mcp_1.mcp; } });
//# sourceMappingURL=index.js.map