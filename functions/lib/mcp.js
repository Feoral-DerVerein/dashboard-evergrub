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
exports.mcp = void 0;
const https_1 = require("firebase-functions/v2/https");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const body_parser_1 = __importDefault(require("body-parser"));
const path_1 = __importDefault(require("path"));
const index_js_1 = require("@modelcontextprotocol/sdk/server/index.js");
const sse_js_1 = require("@modelcontextprotocol/sdk/server/sse.js");
const types_js_1 = require("@modelcontextprotocol/sdk/types.js");
// --- Mock Adapter ---
class MockPOSAdapter {
    async getSales(startDate, endDate) {
        return [
            {
                id: "MOCK-001",
                sourceId: "SQUARE-MOCK-001",
                date: new Date().toISOString(),
                totalAmount: 15.50,
                currency: "USD",
                items: [
                    { productId: "MOCK-PROD-01", productName: "Latte Machiatto (Mock)", quantity: 2, unitPrice: 4.50, totalPrice: 9.00 },
                    { productId: "MOCK-PROD-02", productName: "Croissant (Mock)", quantity: 2, unitPrice: 3.25, totalPrice: 6.50 }
                ],
                status: "completed",
                paymentMethod: "card"
            }
        ];
    }
    async getInventory(productId) {
        return [
            { productId: "PROD-001", name: "Coffee Beans (Mock)", quantity: 50, unit: "kg" }
        ];
    }
}
// --- Main Server Logic ---
// Environment Variables from Firebase Config
// Access via process.env in Gen 2 functions
const swiftpos_adapter_1 = require("./adapters/swiftpos-adapter");
const square_adapter_1 = require("./adapters/square-adapter");
// ... (Environment variables)
const SQUARE_ACCESS_TOKEN = process.env.SQUARE_ACCESS_TOKEN;
const SQUARE_LOCATION_ID = process.env.SQUARE_LOCATION_ID;
const SWIFTPOS_API_URL = process.env.SWIFTPOS_API_URL; // New Env Var
const USE_MOCK = process.env.USE_MOCK === 'true';
let adapter;
if (SWIFTPOS_API_URL && !USE_MOCK) {
    console.log("Using SwiftPOS Adapter");
    adapter = new swiftpos_adapter_1.SwiftPOSAdapter({
        apiUrl: SWIFTPOS_API_URL,
        clientId: process.env.SWIFTPOS_CLIENT_ID || "",
        clientSecret: process.env.SWIFTPOS_CLIENT_SECRET || ""
    });
}
else if (SQUARE_ACCESS_TOKEN && SQUARE_LOCATION_ID && !USE_MOCK) {
    console.log("Using Real Square Adapter");
    adapter = new square_adapter_1.SquareAdapter(); // Use env vars
}
else {
    console.log("Using Mock POS Adapter");
    adapter = new MockPOSAdapter();
}
// MCP Server Instance
const server = new index_js_1.Server({
    name: "negentropy-pos-mcp-server",
    version: "1.0.0",
}, {
    capabilities: {
        tools: {},
    },
});
// Tools Definition
server.setRequestHandler(types_js_1.ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: "get_sales",
                description: "Get sales transactions within a date range",
                inputSchema: {
                    type: "object",
                    properties: {
                        start_date: { type: "string" },
                        end_date: { type: "string" },
                    },
                    required: ["start_date", "end_date"],
                },
            },
            {
                name: "get_inventory",
                description: "Get current inventory levels",
                inputSchema: {
                    type: "object",
                    properties: {
                        product_id: { type: "string" },
                    },
                },
            },
        ],
    };
});
server.setRequestHandler(types_js_1.CallToolRequestSchema, async (request) => {
    try {
        if (request.params.name === "get_sales") {
            const args = request.params.arguments;
            const sales = await adapter.getSales(new Date(args.start_date), new Date(args.end_date));
            return {
                content: [{ type: "text", text: JSON.stringify(sales, null, 2) }],
            };
        }
        if (request.params.name === "get_inventory") {
            const inventory = await adapter.getInventory();
            return {
                content: [{ type: "text", text: JSON.stringify(inventory, null, 2) }],
            };
        }
        throw new Error("Tool not found");
    }
    catch (error) {
        return {
            content: [{ type: "text", text: `Error: ${error.message}` }],
            isError: true,
        };
    }
});
// Express App for Cloud Function
const app = (0, express_1.default)();
app.use((0, cors_1.default)({ origin: true })); // Allow all origins for now
app.use(body_parser_1.default.json());
// Static File Serving (Downloads)
// In Firebase Functions, static files must be accessed via path relative to runtime
// We'll place the executable in a 'public' folder inside 'lib' (compiled output) or use path resolution
app.use('/download', express_1.default.static(path_1.default.join(__dirname, '../public')));
let transport;
app.get("/sse", async (req, res) => {
    transport = new sse_js_1.SSEServerTransport("/api/mcp/message", res);
    await server.connect(transport);
});
// Initialize Admin SDK once
const admin = __importStar(require("firebase-admin"));
if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();
// Ingestion Endpoint (Local Agent -> Cloud)
app.post("/ingest", async (req, res) => {
    try {
        const apiKey = req.headers['authorization'];
        const validApiKey = process.env.SWIFTPOS_CLIENT_SECRET || "temp-secret-key";
        if (apiKey !== validApiKey) {
            res.status(401).json({ error: "Unauthorized" });
            return;
        }
        const { store_id, sales } = req.body;
        if (!sales || !Array.isArray(sales)) {
            res.status(400).json({ error: "Invalid payload: 'sales' array required" });
            return;
        }
        console.log(`[Ingest] Received ${sales.length} sales from ${store_id}`);
        const batch = db.batch();
        const collectionRef = db.collection('pos_sync_sales');
        sales.forEach((sale) => {
            // Use legacy_id + store_id as unique ID
            const docRef = collectionRef.doc(`${store_id}_${sale.legacy_id}`);
            batch.set(docRef, Object.assign(Object.assign({}, sale), { store_id, ingested_at: admin.firestore.FieldValue.serverTimestamp() }));
        });
        await batch.commit();
        res.status(200).json({ success: true, count: sales.length });
    }
    catch (error) {
        console.error("Ingestion Error:", error);
        res.status(500).json({ error: error.message });
    }
});
// START: Square Sync Endpoint
app.post("/sync/square", async (req, res) => {
    try {
        const { userId, days = 30, accessToken, locationId } = req.body;
        if (!userId) {
            res.status(400).json({ error: "Missing userId" });
            return;
        }
        console.log(`[Square Sync] Starting sync for user ${userId} (${days} days)`);
        // Use credentials if provided, otherwise fallback to env vars (via adapter default)
        const adapter = new square_adapter_1.SquareAdapter(accessToken, locationId);
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);
        const sales = await adapter.getSales(startDate, endDate);
        if (sales.length === 0) {
            console.log("[Square Sync] No sales found.");
            res.status(200).json({ success: true, count: 0, message: "No sales found in Square." });
            return;
        }
        const batch = db.batch();
        const collectionRef = db.collection('pos_sync_sales');
        sales.forEach((sale) => {
            const docRef = collectionRef.doc(`${userId}_sq_${sale.sourceId}`);
            batch.set(docRef, Object.assign(Object.assign({}, sale), { store_id: userId, legacy_id: sale.sourceId, ingested_at: admin.firestore.FieldValue.serverTimestamp(), provider: 'square' }));
        });
        await batch.commit();
        console.log(`[Square Sync] Synced ${sales.length} sales.`);
        // --- Inventory Sync ---
        console.log(`[Square Sync] Fetching Inventory...`);
        const inventory = await adapter.getInventory();
        if (inventory.length > 0) {
            const invBatch = db.batch();
            const invCollection = db.collection('pos_sync_inventory');
            inventory.forEach((item) => {
                const docRef = invCollection.doc(`${userId}_sq_${item.productId}`);
                invBatch.set(docRef, Object.assign(Object.assign({}, item), { store_id: userId, provider: 'square', synced_at: admin.firestore.FieldValue.serverTimestamp() }));
            });
            await invBatch.commit();
            console.log(`[Square Sync] Synced ${inventory.length} inventory items.`);
        }
        // ----------------------
        res.status(200).json({
            success: true,
            salesCount: sales.length,
            inventoryCount: inventory.length
        });
    }
    catch (error) {
        console.error("Square Sync Error:", error);
        res.status(500).json({ error: error.message });
    }
});
// END: Square Sync Endpoint
app.post("/message", async (req, res) => {
    if (!transport) {
        res.status(500).send("Transport not initialized");
        return;
    }
    await transport.handlePostMessage(req, res);
});
// Export as Firebase Function
exports.mcp = (0, https_1.onRequest)({
    timeoutSeconds: 60,
    cors: true
}, app);
//# sourceMappingURL=mcp.js.map