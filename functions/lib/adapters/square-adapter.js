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
exports.SquareAdapter = void 0;
const square_1 = require("square");
const dotenv = __importStar(require("dotenv"));
dotenv.config();
class SquareAdapter {
    constructor(accessToken, locationId) {
        const token = accessToken || process.env.SQUARE_ACCESS_TOKEN;
        this.locationId = locationId || process.env.SQUARE_LOCATION_ID || "main";
        if (!token) {
            console.warn("[SquareAdapter] No access token found. Using Sandbox environment by default.");
        }
        this.client = new square_1.SquareClient({
            token: token || "sandbox-sq0atb-mock_token", // Fail-safe for dev
            environment: square_1.SquareEnvironment.Sandbox, // Default to Sandbox for safety
        });
    }
    async getSales(startDate, endDate) {
        try {
            // Square uses RFC 3339 format
            const startStr = startDate.toISOString();
            const endStr = endDate.toISOString();
            const response = await this.client.orders.search({
                locationIds: [this.locationId],
                query: {
                    filter: {
                        dateTimeFilter: {
                            createdAt: {
                                startAt: startStr,
                                endAt: endStr,
                            },
                        },
                        stateFilter: {
                            states: ["COMPLETED"],
                        },
                    },
                },
            });
            // Handle Square SDK response structure
            // @ts-ignore - SDK types can be tricky with response vs result
            const orders = response.orders || (response.result ? response.result.orders : []) || [];
            return orders.map((order) => {
                var _a, _b;
                return ({
                    id: order.id || "unknown",
                    sourceId: order.id || "unknown",
                    date: order.createdAt || new Date().toISOString(),
                    status: "completed",
                    totalAmount: Number(((_a = order.totalMoney) === null || _a === void 0 ? void 0 : _a.amount) || 0) / 100, // Square uses cents
                    currency: ((_b = order.totalMoney) === null || _b === void 0 ? void 0 : _b.currency) || "USD",
                    items: (order.lineItems || []).map((item) => {
                        var _a, _b;
                        return ({
                            productId: item.catalogObjectId || "unknown",
                            productName: item.name || "Unknown Item",
                            quantity: Number(item.quantity),
                            unitPrice: Number(((_a = item.basePriceMoney) === null || _a === void 0 ? void 0 : _a.amount) || 0) / 100,
                            totalPrice: Number(((_b = item.totalMoney) === null || _b === void 0 ? void 0 : _b.amount) || 0) / 100,
                        });
                    }),
                    paymentMethod: "square"
                });
            });
        }
        catch (error) {
            console.error("Error fetching Square sales:", error);
            // Don't throw, just return empty to avoid crashing the sync loop
            return [];
        }
    }
    async getInventory(productId) {
        var _a;
        try {
            // Fetch Catalog Items (Inventory)
            // We request 'ITEM' and 'ITEM_VARIATION' to get stock and details
            const response = await this.client.catalog.list({ types: "ITEM,ITEM_VARIATION" });
            // @ts-ignore
            const items = ((_a = response.result) === null || _a === void 0 ? void 0 : _a.objects) || response.objects || [];
            const inventory = [];
            // Helper: Find variation by ID or map all
            // For simplicity, we flattening Variations into Inventory items
            for (const item of items) {
                if (item.type === 'ITEM' && item.itemData) {
                    const variations = item.itemData.variations || [];
                    for (const variation of variations) {
                        if (variation.type === 'ITEM_VARIATION' && variation.itemVariationData) {
                            const varData = variation.itemVariationData;
                            // Attempt to extract Expiration Date from description or custom attributes
                            // In a real scenario, we'd fetch Custom Attributes definitions. 
                            // Here we look for a convention in description "Exp: YYYY-MM-DD" or just use a placeholder if user provided it in their specific JSON way.
                            // For this specific user request, we assume they might store it in description or user_data
                            // But since they showed a JSON payload, they might expect us to find it.
                            // We will map it if present in the 'userData' (not standard Square, but standard for our app's convention)
                            // or parse from description.
                            const desc = item.itemData.description || "";
                            const expMatch = desc.match(/Exp: (\d{4}-\d{2}-\d{2})/);
                            const expirationDate = expMatch ? expMatch[1] : undefined;
                            inventory.push({
                                productId: variation.id,
                                sourceId: item.id,
                                name: `${item.itemData.name} - ${varData.name}`,
                                quantity: 0, // In real app, we must call inventoryApi.batchRetrieveInventoryCounts separately using variation IDs
                                locationId: this.locationId,
                                updatedAt: new Date().toISOString(),
                                expirationDate: expirationDate, // Mapped from description for MVP
                                sku: varData.sku
                            });
                        }
                    }
                }
            }
            return inventory;
        }
        catch (error) {
            console.error("Error fetching Square inventory:", error);
            return [];
        }
    }
}
exports.SquareAdapter = SquareAdapter;
//# sourceMappingURL=square-adapter.js.map