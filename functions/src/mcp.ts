import { onRequest } from "firebase-functions/v2/https";
import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import path from "path";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";

import {
    CallToolRequestSchema,
    ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
// import { SquareClient } from "square"; // Unused
// --- Adapter Interfaces ---
import { POSSale, POSAdapter } from "./types/mcp";

// --- Mock Adapter ---

class MockPOSAdapter implements POSAdapter {
    async getSales(startDate: Date, endDate: Date): Promise<POSSale[]> {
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

    async getInventory(productId?: string): Promise<any[]> {
        return [
            { productId: "PROD-001", name: "Coffee Beans (Mock)", quantity: 50, unit: "kg" }
        ];
    }
}

// --- Main Server Logic ---

// Environment Variables from Firebase Config
// Access via process.env in Gen 2 functions
import { SwiftPOSAdapter } from "./adapters/swiftpos-adapter";
import { SquareAdapter } from "./adapters/square-adapter";

// ... (Environment variables)
const SQUARE_ACCESS_TOKEN = process.env.SQUARE_ACCESS_TOKEN;
const SQUARE_LOCATION_ID = process.env.SQUARE_LOCATION_ID;
const SWIFTPOS_API_URL = process.env.SWIFTPOS_API_URL; // New Env Var
const USE_MOCK = process.env.USE_MOCK === 'true';

let adapter: POSAdapter;

if (SWIFTPOS_API_URL && !USE_MOCK) {
    console.log("Using SwiftPOS Adapter");
    adapter = new SwiftPOSAdapter({
        apiUrl: SWIFTPOS_API_URL,
        clientId: process.env.SWIFTPOS_CLIENT_ID || "",
        clientSecret: process.env.SWIFTPOS_CLIENT_SECRET || ""
    });
} else if (SQUARE_ACCESS_TOKEN && SQUARE_LOCATION_ID && !USE_MOCK) {
    console.log("Using Real Square Adapter");
    adapter = new SquareAdapter(); // Use env vars
} else {
    console.log("Using Mock POS Adapter");
    adapter = new MockPOSAdapter();
}

// MCP Server Instance
const server = new Server(
    {
        name: "negentropy-pos-mcp-server",
        version: "1.0.0",
    },
    {
        capabilities: {
            tools: {},
        },
    }
);

// Tools Definition
server.setRequestHandler(ListToolsRequestSchema, async () => {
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

server.setRequestHandler(CallToolRequestSchema, async (request) => {
    try {
        if (request.params.name === "get_sales") {
            const args = request.params.arguments as any;
            const sales = await adapter.getSales(
                new Date(args.start_date),
                new Date(args.end_date)
            );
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
    } catch (error: any) {
        return {
            content: [{ type: "text", text: `Error: ${error.message}` }],
            isError: true,
        };
    }
});

// Express App for Cloud Function
const app = express();
app.use(cors({ origin: true })); // Allow all origins for now
app.use(bodyParser.json());

// Static File Serving (Downloads)
// In Firebase Functions, static files must be accessed via path relative to runtime
// We'll place the executable in a 'public' folder inside 'lib' (compiled output) or use path resolution
app.use('/download', express.static(path.join(__dirname, '../public')));

let transport: SSEServerTransport;

app.get("/sse", async (req, res) => {
    transport = new SSEServerTransport("/api/mcp/message", res);
    await server.connect(transport);
});


// Initialize Admin SDK once
import * as admin from "firebase-admin";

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

        sales.forEach((sale: any) => {
            // Use legacy_id + store_id as unique ID
            const docRef = collectionRef.doc(`${store_id}_${sale.legacy_id}`);
            batch.set(docRef, {
                ...sale,
                store_id,
                ingested_at: admin.firestore.FieldValue.serverTimestamp()
            });
        });

        await batch.commit();
        res.status(200).json({ success: true, count: sales.length });

    } catch (error: any) {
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
        const adapter = new SquareAdapter(accessToken, locationId);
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
            batch.set(docRef, {
                ...sale,
                store_id: userId, // Link to user's tenant
                legacy_id: sale.sourceId,
                ingested_at: admin.firestore.FieldValue.serverTimestamp(),
                provider: 'square'
            });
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
                invBatch.set(docRef, {
                    ...item,
                    store_id: userId,
                    provider: 'square',
                    synced_at: admin.firestore.FieldValue.serverTimestamp()
                });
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
    } catch (error: any) {
        console.error("Square Sync Error:", error);
        res.status(500).json({ error: error.message });
    }
});
// END: Square Sync Endpoint

// ============================================================================
// COMERZZIA POS SYNC ENDPOINT
// ============================================================================
app.post("/sync/comerzzia", async (req, res) => {
    try {
        const { userId, storeIds, days, apiKey, apiBaseUrl } = req.body;

        if (!userId) {
            res.status(400).json({ error: "Missing userId" });
            return;
        }

        if (!apiKey || !apiBaseUrl) {
            res.status(400).json({ error: "Missing Comerzzia API credentials (apiKey, apiBaseUrl)" });
            return;
        }

        console.log(`[Comerzzia Sync] Starting sync for user ${userId}, stores: ${storeIds?.join(',')} or ALL`);

        // Import Comerzzia adapter
        const { ComerzziaPOSAdapter } = await import('./adapters/comerzzia-adapter');

        // Initialize adapter with credentials from request
        const adapter = new ComerzziaPOSAdapter({
            apiKey,
            apiBaseUrl,
            storeIds: storeIds || [], // Empty array = sync all stores
            timeout: 30000,
            retryAttempts: 3,
            debug: false,
        });

        // Test connection first
        const isConnected = await adapter.testConnection();
        if (!isConnected) {
            res.status(500).json({ error: "Failed to connect to Comerzzia API. Check credentials." });
            return;
        }

        // Calculate date range
        const daysToSync = days || 30;
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - daysToSync);

        // --- SALES SYNC ---
        console.log(`[Comerzzia Sync] Fetching sales from ${startDate.toISOString()} to ${endDate.toISOString()}...`);
        const sales = await adapter.getSales(startDate, endDate);

        if (sales.length > 0) {
            const salesBatch = db.batch();
            const salesCollection = db.collection('pos_sync_sales');

            sales.forEach((sale) => {
                const docRef = salesCollection.doc(`${userId}_comerzzia_${sale.id}`);
                salesBatch.set(docRef, {
                    ...sale,
                    tenant_id: userId,
                    synced_at: admin.firestore.FieldValue.serverTimestamp(),
                    provider: 'comerzzia'
                });
            });

            await salesBatch.commit();
            console.log(`[Comerzzia Sync] Synced ${sales.length} sales transactions.`);
        }

        // --- PRODUCTS SYNC ---
        console.log(`[Comerzzia Sync] Fetching products...`);
        const products = await adapter.getProducts();

        if (products.length > 0) {
            const productsBatch = db.batch();
            const productsCollection = db.collection('pos_sync_inventory');

            products.forEach((product) => {
                const docRef = productsCollection.doc(`${userId}_comerzzia_${product.sku}`);
                productsBatch.set(docRef, {
                    ...product,
                    tenant_id: userId,
                    synced_at: admin.firestore.FieldValue.serverTimestamp(),
                    provider: 'comerzzia'
                });
            });

            await productsBatch.commit();
            console.log(`[Comerzzia Sync] Synced ${products.length} products.`);
        }

        // --- INVENTORY SYNC ---
        console.log(`[Comerzzia Sync] Fetching inventory levels...`);
        const inventory = await adapter.getInventory();

        if (inventory.length > 0) {
            const invBatch = db.batch();
            const invCollection = db.collection('pos_sync_inventory');

            inventory.forEach((item) => {
                const docRef = invCollection.doc(`${userId}_comerzzia_inv_${item.sku}_${item.store_id}`);
                invBatch.set(docRef, {
                    ...item,
                    tenant_id: userId,
                    synced_at: admin.firestore.FieldValue.serverTimestamp(),
                    provider: 'comerzzia'
                });
            });

            await invBatch.commit();
            console.log(`[Comerzzia Sync] Synced ${inventory.length} inventory records.`);
        }

        // --- STOCK MOVEMENTS SYNC (Optional) ---
        console.log(`[Comerzzia Sync] Fetching stock movements...`);
        const movements = await adapter.getStockMovements(startDate, endDate);

        if (movements.length > 0) {
            const moveBatch = db.batch();
            const moveCollection = db.collection('pos_sync_stock_movements');

            movements.forEach((movement) => {
                const docRef = moveCollection.doc(`${userId}_comerzzia_${movement.id}`);
                moveBatch.set(docRef, {
                    ...movement,
                    tenant_id: userId,
                    synced_at: admin.firestore.FieldValue.serverTimestamp(),
                    provider: 'comerzzia'
                });
            });

            await moveBatch.commit();
            console.log(`[Comerzzia Sync] Synced ${movements.length} stock movements.`);
        }

        // Return summary
        res.status(200).json({
            success: true,
            summary: {
                sales: sales.length,
                products: products.length,
                inventory: inventory.length,
                stock_movements: movements.length,
            },
            sync_period: {
                start: startDate.toISOString(),
                end: endDate.toISOString(),
            },
            stores_synced: storeIds || 'ALL',
        });

    } catch (error: any) {
        console.error("[Comerzzia Sync] Error:", error);
        res.status(500).json({
            error: error.message,
            details: error.stack
        });
    }
});
// END: Comerzzia Sync Endpoint

app.post("/message", async (req, res) => {
    if (!transport) {
        res.status(500).send("Transport not initialized");
        return;
    }
    await transport.handlePostMessage(req, res);
});


// Export as Firebase Function
export const mcp = onRequest({
    timeoutSeconds: 60,
    cors: true
}, app);
